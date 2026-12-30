"""
Factory Boy factories for all CyberSandbox models.

Usage:
    from tests.factories import ThreatIndicatorFactory
    ioc = ThreatIndicatorFactory()
"""
import uuid
import factory
from factory.django import DjangoModelFactory
from django.contrib.auth import get_user_model
from django.utils import timezone

from apps.threat_detection.models import ThreatIndicator, PacketAnalysis
from apps.incidents.models import Incident
from apps.blockchain.models import BlockchainTransaction

User = get_user_model()


class UserFactory(DjangoModelFactory):
    class Meta:
        model = User

    id = factory.LazyFunction(uuid.uuid4)
    username = factory.Sequence(lambda n: f'user_{n}')
    email = factory.Sequence(lambda n: f'user_{n}@test.io')
    first_name = factory.Faker('first_name')
    last_name = factory.Faker('last_name')
    password = factory.PostGenerationMethodCall('set_password', 'TestPass123!')
    role = 'analyst'
    avatar_initials = factory.LazyAttribute(
        lambda o: (o.first_name[:1] + o.last_name[:1]).upper()
    )
    is_active = True


class AnalystFactory(UserFactory):
    role = 'analyst'


class ValidatorFactory(UserFactory):
    role = 'validator'


class AdminFactory(UserFactory):
    role = 'administrator'


class ThreatIndicatorFactory(DjangoModelFactory):
    class Meta:
        model = ThreatIndicator

    id = factory.LazyFunction(uuid.uuid4)
    ioc_type = factory.Iterator(['ip', 'domain', 'hash', 'url'])
    value = factory.Faker('ipv4')
    severity = factory.Iterator(['critical', 'high', 'medium', 'low'])
    status = 'pending'
    attack_class = factory.Iterator([
        'Ransomware', 'Phishing', 'DDoS', 'Clean', 'Malware',
    ])
    ml_confidence = factory.Faker('pyfloat', min_value=0.5, max_value=1.0)
    ml_model_used = 'Ensemble'
    country_code = factory.Faker('country_code')
    source = 'Internal'
    submitted_by = factory.SubFactory(AnalystFactory)

    class Meta:
        model = ThreatIndicator
        django_get_or_create = ('value',)


class CriticalIocFactory(ThreatIndicatorFactory):
    severity = 'critical'
    attack_class = 'Ransomware'
    ml_confidence = 0.98


class PacketAnalysisFactory(DjangoModelFactory):
    class Meta:
        model = PacketAnalysis

    id = factory.LazyFunction(uuid.uuid4)
    submitted_by = factory.SubFactory(AnalystFactory)
    original_filename = factory.Faker('file_name', extension='pcap')
    file_hash_sha256 = factory.Faker('sha256')
    file_size_bytes = factory.Faker('random_int', min=1000, max=100000000)
    analysis_depth = 'quick'
    status = 'queued'
    modules_enabled = {'port_scan': True, 'ddos': True, 'c2': True, 'exfil': False}


class IncidentFactory(DjangoModelFactory):
    class Meta:
        model = Incident

    id = factory.LazyFunction(uuid.uuid4)
    title = factory.Faker('sentence', nb_words=6)
    description = factory.Faker('paragraph')
    severity = factory.Iterator(['critical', 'high', 'medium', 'low'])
    status = factory.Iterator(['new', 'triaging', 'contained'])
    lead_analyst = factory.SubFactory(AnalystFactory)


class CriticalIncidentFactory(IncidentFactory):
    severity = 'critical'
    status = 'new'


class BlockchainTXFactory(DjangoModelFactory):
    class Meta:
        model = BlockchainTransaction

    id = factory.LazyFunction(uuid.uuid4)
    tx_hash = factory.Sequence(lambda n: f'0x{uuid.uuid4().hex}')
    block_number = factory.Sequence(lambda n: 18420000 + n)
    action_type = factory.Iterator([
        'validateThreat', 'anchorEvidence', 'updateReputation',
        'grantRole', 'mintCertificate',
    ])
    from_address = factory.LazyFunction(lambda: f'0x{uuid.uuid4().hex[:40]}')
    to_address = 'ThreatRegistry.sol'
    gas_used = factory.Faker('random_int', min=21000, max=80000)
    status = 'confirmed'
    network = 'polygon'
    payload = factory.LazyFunction(lambda: {'data': 'test_payload', 'source': 'factory'})

    class Meta:
        model = BlockchainTransaction
        django_get_or_create = ('tx_hash',)
