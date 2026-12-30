import re

with open('apps/threat_detection/views.py', 'r') as f:
    content = f.read()

# Remove organization from select_related
content = re.sub(r", 'organization'", "", content)
content = re.sub(r"'organization', ", "", content)

# ThreatFeedView
content = re.sub(r"""        # ── Org isolation.*?# ────────────────────────────────────────────────────────────────────""", 
                 r"""        if self.request.user.is_authenticated:
            qs = qs.filter(submitted_by=self.request.user)""", content, flags=re.DOTALL)

# ThreatFeedView perform_create
content = re.sub(r"        org = self.request.user.organization\n        ioc = serializer.save\(submitted_by=self.request.user, organization=org\)",
                 r"        ioc = serializer.save(submitted_by=self.request.user)", content)

# CampaignViewSet
content = re.sub(r"        user_org = getattr\(self\.request\.user, 'organization', None\)\n        if user_org:\n            return qs\.filter\(linked_iocs__organization=user_org\)\.distinct\(\)\n        return qs\.filter\(linked_iocs__submitted_by=self\.request\.user\)\.distinct\(\)",
                 r"        return qs.filter(linked_iocs__submitted_by=self.request.user).distinct() if self.request.user.is_authenticated else qs", content)

# ThreatStatsView
content = re.sub(r"        user_org = getattr\(request\.user, 'organization', None\)\n        if user_org:\n            base_qs = ThreatIndicator\.objects\.filter\(organization=user_org\)\n        else:\n            base_qs = ThreatIndicator\.objects\.filter\(submitted_by=request\.user\) if request\.user\.is_authenticated else ThreatIndicator\.objects\.all\(\)",
                 r"        base_qs = ThreatIndicator.objects.filter(submitted_by=request.user) if request.user.is_authenticated else ThreatIndicator.objects.all()", content)

# ThreatMarkFalsePositiveView and RemediationUpdateView and delete block
content = re.sub(r"        user_org = getattr\(request\.user, 'organization', None\)\n        if user_org and ioc\.organization != user_org:\n            return Response\(\{'error': 'Threat not found'\}, status=404\)\n        if not user_org and ioc\.submitted_by != request\.user:\n            return Response\(\{'error': 'Threat not found'\}, status=404\)",
                 r"        if ioc.submitted_by != request.user:\n            return Response({'error': 'Threat not found'}, status=404)", content)

# ThreatExportView
content = re.sub(r"        user_org = getattr\(request\.user, 'organization', None\)\n        if user_org:\n            qs = ThreatIndicator\.objects\.filter\(organization=user_org\)\n        else:\n            qs = ThreatIndicator\.objects\.filter\(submitted_by=request\.user\)",
                 r"        qs = ThreatIndicator.objects.filter(submitted_by=request.user)", content)

# AssetProfileViewSet
content = re.sub(r"        user_org = getattr\(self\.request\.user, 'organization', None\)\n        if user_org:\n            return qs\.filter\(organization=user_org\)\n        return qs\.filter\(owner_contact=self\.request\.user\.email\) if self\.request\.user\.is_authenticated else qs",
                 r"        return qs.filter(owner_contact=self.request.user.email) if self.request.user.is_authenticated else qs", content)

# PriorityQueueView
content = re.sub(r"            user_org = getattr\(request\.user, 'organization', None\)\n            if user_org:\n                base_qs = ThreatIndicator\.objects\.filter\(Q\(organization=user_org\) \| Q\(organization__isnull=True\)\)\n            else:\n                base_qs = ThreatIndicator\.objects\.filter\(Q\(submitted_by=request\.user\) \| Q\(organization__isnull=True\)\)\n        else:\n            base_qs = ThreatIndicator\.objects\.filter\(organization__isnull=True\)",
                 r"            base_qs = ThreatIndicator.objects.filter(submitted_by=request.user)\n        else:\n            base_qs = ThreatIndicator.objects.all()", content)

# BlockThreatView block creation
content = re.sub(r"            organization=request\.user\.organization,   # org isolation",
                 r"", content)

# delete block (continued)
content = re.sub(r"            if block\.organization and block\.organization != user_org:\n                return Response\(\{'error': 'Not found'\}, status=404\)",
                 r"", content)

# BlocklistView
content = re.sub(r"""        # ── Org isolation ─────────────────────────────────────────────────.*?# ────────────────────────────────────────────────────────────────""",
                 r"""        if request.user.is_authenticated:
            blocks = BlockedIndicator.objects.filter(is_active=True, blocked_by=request.user).select_related('threat', 'blocked_by', 'threat__linked_asset').order_by('-blocked_at')
        else:
            blocks = BlockedIndicator.objects.filter(is_active=True).select_related('threat', 'blocked_by', 'threat__linked_asset').order_by('-blocked_at')""", content, flags=re.DOTALL)

# AgentListView get
content = re.sub(r"""        # ── Org isolation ─────────────────────────────────────────────────.*?# ────────────────────────────────────────────────────────────────""",
                 r"""        if request.user.is_authenticated:
            agents = SystemAgent.objects.filter(is_active=True, registered_by=request.user).select_related('linked_asset')
        else:
            agents = SystemAgent.objects.filter(is_active=True).select_related('linked_asset')""", content, flags=re.DOTALL)

# AgentListView post
content = re.sub(r"                            organization=request\.user\.organization\)  # auto-attach org",
                 r"                            )", content)

# AgentDataView post
content = re.sub(r"                organization=agent\.organization,   # scope threat to agent's org", "", content)
content = re.sub(r"                    'organization': agent\.organization,", "", content)

# save_threat_remediation_history
content = re.sub(r"    user_org = getattr\(user, 'organization', None\) if user else None\n    org = ioc\.organization or user_org\n\n    hist, created = ThreatRemediationHistory\.objects\.get_or_create\(\n        value=ioc\.value,\n        organization=org,",
                 r"    hist, created = ThreatRemediationHistory.objects.get_or_create(\n        value=ioc.value,", content)

# ThreatHistoryView
content = re.sub(r"        if request\.user\.is_authenticated:\n            user_org = getattr\(request\.user, 'organization', None\)\n        else:\n            user_org = None\n        if user_org:\n            qs = ThreatRemediationHistory\.objects\.filter\(Q\(organization=user_org\) \| Q\(organization__isnull=True\)\)\n        else:\n            qs = ThreatRemediationHistory\.objects\.filter\(Q\(resolved_by=request\.user\) \| Q\(organization__isnull=True\)\) if request\.user\.is_authenticated else ThreatRemediationHistory\.objects\.filter\(organization__isnull=True\)",
                 r"        qs = ThreatRemediationHistory.objects.filter(resolved_by=request.user) if request.user.is_authenticated else ThreatRemediationHistory.objects.all()", content)

# ThreatRemediationStatsView
content = re.sub(r"        if request\.user\.is_authenticated:\n            user_org = getattr\(request\.user, 'organization', None\)\n            if user_org:\n                base_qs = ThreatRemediationHistory\.objects\.filter\(organization=user_org\)\n            else:\n                base_qs = ThreatRemediationHistory\.objects\.filter\(resolved_by=request\.user\)\n        else:\n            base_qs = ThreatRemediationHistory\.objects\.all\(\)",
                 r"        base_qs = ThreatRemediationHistory.objects.filter(resolved_by=request.user) if request.user.is_authenticated else ThreatRemediationHistory.objects.all()", content)

# ApplyPastSolutionView
content = re.sub(r"        user_org = getattr\(request\.user, 'organization', None\)\n        if user_org and hist\.organization != user_org:\n            return Response\(\{'error': 'Historical solution does not belong to your organization'\}, status=403\)",
                 r"        if hist.resolved_by != request.user:\n            return Response({'error': 'Historical solution does not belong to you'}, status=403)", content)
content = re.sub(r"                    'organization': request\.user\.organization,", "", content)

# AutoResponseLogView
content = re.sub(r"        org = getattr\(request\.user, 'organization', None\)\n        if org:\n            qs = AutoResponseLog\.objects\.filter\(Q\(organization=org\) \| Q\(organization__isnull=True\)\)\.select_related\('ioc'\)\.order_by\('-pipeline_start'\)\n        else:\n            qs = AutoResponseLog\.objects\.filter\(organization__isnull=True\)\.select_related\('ioc'\)\.order_by\('-pipeline_start'\)",
                 r"        qs = AutoResponseLog.objects.all().select_related('ioc').order_by('-pipeline_start')", content)

# AutoResponseDetailView
content = re.sub(r"        org = getattr\(request\.user, 'organization', None\)\n        try:\n            log = AutoResponseLog\.objects\.select_related\('ioc'\)\.get\(id=pk, organization=org\)",
                 r"        try:\n            log = AutoResponseLog.objects.select_related('ioc').get(id=pk)", content)


with open('apps/threat_detection/views.py', 'w') as f:
    f.write(content)
