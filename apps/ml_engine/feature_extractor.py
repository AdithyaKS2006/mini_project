"""
Feature extraction for network traffic and input data.
Extracts 45 features used by all ML models.
"""
import numpy as np
import pandas as pd
import re
import urllib.parse
from typing import Dict, Any, List


class FeatureExtractor:
    """
    Extracts numerical features from various input types:
    - IP addresses
    - URLs / domains
    - HTTP request data
    - Network packet metadata
    - Login attempt records
    """
    
    FEATURE_NAMES = [
        # URL/Domain features (15)
        'url_length', 'domain_length', 'subdomain_count', 'path_depth',
        'has_ip_in_url', 'special_char_count', 'digit_count', 'tld_suspicious',
        'query_param_count', 'has_at_symbol', 'has_double_slash', 'domain_entropy',
        'url_entropy', 'suspicious_keywords_count', 'redirect_count',
        
        # Network features (15)
        'packet_size_mean', 'packet_size_std', 'inter_arrival_time_mean',
        'inter_arrival_time_std', 'packets_per_second', 'bytes_per_second',
        'syn_flag_ratio', 'ack_flag_ratio', 'rst_flag_ratio', 'fin_flag_ratio',
        'unique_dest_ports', 'unique_source_ips', 'protocol_type',
        'connection_duration', 'payload_entropy',
        
        # Login/Brute force features (8)
        'login_attempts_last_minute', 'login_attempts_last_hour',
        'unique_usernames_tried', 'failed_ratio', 'time_between_attempts',
        'ip_reputation_score', 'user_agent_entropy', 'request_rate',
        
        # SQL/Content features (7)
        'sql_keyword_count', 'special_sql_chars', 'query_length',
        'nested_query_depth', 'union_keywords', 'comment_sequences',
        'encoded_content_ratio',
    ]
    
    SUSPICIOUS_KEYWORDS = [
        'login', 'verify', 'account', 'update', 'secure', 'banking',
        'paypal', 'password', 'confirm', 'suspend', 'free', 'winner',
        'click', 'urgent', 'limited', 'offer', 'prize', 'alert',
    ]
    
    SQL_KEYWORDS = [
        'select', 'insert', 'update', 'delete', 'drop', 'union',
        'exec', 'execute', 'xp_', 'sp_', 'sys', 'information_schema',
        'char', 'cast', 'convert', 'waitfor', 'delay', 'benchmark',
    ]
    
    SUSPICIOUS_TLDS = ['.xyz', '.tk', '.ml', '.ga', '.cf', '.gq', '.pw', '.top', '.click']
    
    @classmethod
    def extract(cls, data: Dict[str, Any]) -> np.ndarray:
        """
        Main extraction method. Accepts flexible input dict and returns feature vector.
        
        data keys (all optional, defaults to 0 if missing):
        - url: string URL or domain
        - ip: source IP address
        - packets: list of packet dicts
        - login_data: dict with login attempt info
        - query: raw query string
        - headers: HTTP headers dict
        """
        features = []
        
        # URL features
        url = data.get('url', '')
        features.extend(cls._extract_url_features(url))
        
        # Network features
        packets = data.get('packets', [])
        features.extend(cls._extract_network_features(packets, data))
        
        # Login features
        login_data = data.get('login_data', {})
        features.extend(cls._extract_login_features(login_data))
        
        # SQL features
        query = data.get('query', data.get('url', ''))
        features.extend(cls._extract_sql_features(query))
        
        return np.array(features, dtype=np.float32)
    
    @classmethod
    def _extract_url_features(cls, url: str) -> List[float]:
        if not url:
            return [0.0] * 15
        
        try:
            parsed = urllib.parse.urlparse(url)
            domain = parsed.netloc or url
        except Exception:
            domain = url
        
        def entropy(s):
            if not s: return 0.0
            from collections import Counter
            import math
            c = Counter(s)
            length = len(s)
            return -sum((count/length) * math.log2(count/length) for count in c.values())
        
        def has_ip(url):
            return 1.0 if re.search(r'\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}', url) else 0.0
        
        suspicious_kw = sum(1 for kw in cls.SUSPICIOUS_KEYWORDS if kw in url.lower())
        suspicious_tld = 1.0 if any(url.lower().endswith(tld) for tld in cls.SUSPICIOUS_TLDS) else 0.0
        
        subdomains = domain.split('.')[:-2] if '.' in domain else []
        path_parts = [p for p in (parsed.path if hasattr(parsed, 'path') else '').split('/') if p]
        query_params = len(urllib.parse.parse_qs(parsed.query if hasattr(parsed, 'query') else ''))
        
        return [
            float(len(url)),
            float(len(domain)),
            float(len(subdomains)),
            float(len(path_parts)),
            has_ip(url),
            float(len(re.findall(r'[!@#$%^&*()_+=\[\]{};:|,<>?]', url))),
            float(len(re.findall(r'\d', url))),
            suspicious_tld,
            float(query_params),
            1.0 if '@' in url else 0.0,
            1.0 if '//' in url[8:] else 0.0,
            entropy(domain),
            entropy(url),
            float(suspicious_kw),
            float(url.count('redirect') + url.count('goto') + url.count('return')),
        ]
    
    @classmethod
    def _extract_network_features(cls, packets: List[Dict], data: Dict) -> List[float]:
        if not packets:
            # Extract from flat data if no packets
            return [
                float(data.get('packet_size_mean', 0)),
                float(data.get('packet_size_std', 0)),
                float(data.get('inter_arrival_mean', 0)),
                float(data.get('inter_arrival_std', 0)),
                float(data.get('packets_per_second', 0)),
                float(data.get('bytes_per_second', 0)),
                float(data.get('syn_ratio', 0)),
                float(data.get('ack_ratio', 0)),
                float(data.get('rst_ratio', 0)),
                float(data.get('fin_ratio', 0)),
                float(data.get('unique_ports', 0)),
                float(data.get('unique_ips', 0)),
                float({'tcp': 1, 'udp': 2, 'icmp': 3}.get(data.get('protocol', 'tcp'), 0)),
                float(data.get('duration', 0)),
                float(data.get('payload_entropy', 0)),
            ]
        
        sizes = [p.get('size', 0) for p in packets]
        arrivals = [p.get('time', 0) for p in packets]
        inter_arrivals = [arrivals[i+1]-arrivals[i] for i in range(len(arrivals)-1)] if len(arrivals) > 1 else [0]
        
        syn = sum(1 for p in packets if p.get('flags', {}).get('SYN'))
        ack = sum(1 for p in packets if p.get('flags', {}).get('ACK'))
        rst = sum(1 for p in packets if p.get('flags', {}).get('RST'))
        fin = sum(1 for p in packets if p.get('flags', {}).get('FIN'))
        total = max(len(packets), 1)
        duration = max((arrivals[-1] - arrivals[0]) if len(arrivals) > 1 else 1, 0.001)
        
        return [
            float(np.mean(sizes)),
            float(np.std(sizes)) if len(sizes) > 1 else 0.0,
            float(np.mean(inter_arrivals)),
            float(np.std(inter_arrivals)) if len(inter_arrivals) > 1 else 0.0,
            float(len(packets) / duration),
            float(sum(sizes) / duration),
            float(syn / total),
            float(ack / total),
            float(rst / total),
            float(fin / total),
            float(len(set(p.get('dest_port', 0) for p in packets))),
            float(len(set(p.get('src_ip', '') for p in packets))),
            1.0,  # protocol_type (TCP default)
            float(duration),
            0.0,  # payload_entropy placeholder
        ]
    
    @classmethod
    def _extract_login_features(cls, login_data: Dict) -> List[float]:
        return [
            float(login_data.get('attempts_last_minute', 0)),
            float(login_data.get('attempts_last_hour', 0)),
            float(login_data.get('unique_usernames', 0)),
            float(login_data.get('failed_ratio', 0)),
            float(login_data.get('time_between_attempts', 60)),
            float(login_data.get('ip_reputation', 50)),
            float(login_data.get('user_agent_entropy', 0)),
            float(login_data.get('request_rate', 0)),
        ]
    
    @classmethod
    def _extract_sql_features(cls, text: str) -> List[float]:
        if not text:
            return [0.0] * 7
        
        text_lower = text.lower()
        sql_count = sum(1 for kw in cls.SQL_KEYWORDS if kw in text_lower)
        special_chars = len(re.findall(r"[';\"\\-]", text))
        nested_depth = text_lower.count('select')
        union_count = text_lower.count('union')
        comment_count = len(re.findall(r'(--|#|/\*)', text))
        encoded_ratio = len(re.findall(r'%[0-9a-fA-F]{2}', text)) / max(len(text), 1)
        
        return [
            float(sql_count),
            float(special_chars),
            float(len(text)),
            float(nested_depth),
            float(union_count),
            float(comment_count),
            float(encoded_ratio),
        ]
    
    @classmethod
    def batch_extract(cls, data_list: List[Dict]) -> np.ndarray:
        return np.array([cls.extract(d) for d in data_list])
