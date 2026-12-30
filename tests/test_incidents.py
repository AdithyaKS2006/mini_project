"""
Tests for incident management — CRUD, assignment, status tracking, SLA.
"""
import pytest
from uuid import uuid4


class TestIncidentCRUD:
    """Tests for incident creation, retrieval, update, and delete."""

    def test_list_incidents(self, analyst_client, sample_incident):
        """Authenticated users can list incidents."""
        response = analyst_client.get('/api/v1/incidents/')
        assert response.status_code == 200
        assert response.data['count'] >= 1

    def test_get_incident_detail(self, analyst_client, sample_incident):
        """Can retrieve a specific incident by ID."""
        response = analyst_client.get(f'/api/v1/incidents/{sample_incident.id}/')
        assert response.status_code == 200
        assert response.data['incident_id'] == sample_incident.incident_id
        assert response.data['severity'] == 'critical'
        assert response.data['status'] == 'triaging'

    def test_create_incident(self, db, analyst_client):
        """Authenticated users can create incidents."""
        response = analyst_client.post('/api/v1/incidents/', {
            'title': 'New Security Incident',
            'description': 'Suspicious activity detected',
            'severity': 'high',
        })
        assert response.status_code == 201
        assert response.data['incident_id'].startswith('INC-')
        assert response.data['severity'] == 'high'

    def test_create_incident_auto_assigns_creator_as_lead(self, db, analyst_client, analyst_user):
        """Creator is auto-assigned as lead analyst if not specified."""
        response = analyst_client.post('/api/v1/incidents/', {
            'title': 'Auto-assigned Incident',
            'severity': 'medium',
        })
        assert response.status_code == 201

        from apps.incidents.models import Incident
        incident = Incident.objects.get(incident_id=response.data['incident_id'])
        assert incident.lead_analyst == analyst_user

    def test_update_incident_status(self, analyst_client, sample_incident):
        """Incident status can be updated."""
        response = analyst_client.patch(
            f'/api/v1/incidents/{sample_incident.id}/',
            {'status': 'contained'},
        )
        assert response.status_code == 200
        sample_incident.refresh_from_db()
        assert sample_incident.status == 'contained'

    def test_delete_incident(self, analyst_client, sample_incident):
        """Incidents can be deleted."""
        response = analyst_client.delete(f'/api/v1/incidents/{sample_incident.id}/')
        assert response.status_code == 204

    def test_invalid_incident_id_returns_404(self, analyst_client):
        """Non-existent incident ID returns 404."""
        response = analyst_client.get(f'/api/v1/incidents/{uuid4()}/')
        assert response.status_code == 404


class TestIncidentTimeline:
    """Tests for incident timeline events."""

    def test_add_timeline_event(self, analyst_client, sample_incident):
        """Timeline events can be added to an incident."""
        response = analyst_client.post(
            f'/api/v1/incidents/{sample_incident.id}/timeline/',
            {
                'event_type': 'detection',
                'description': 'SIEM alert triggered',
            },
        )
        assert response.status_code == 201
        assert response.data['event_type'] == 'detection'

    def test_get_timeline(self, analyst_client, sample_incident):
        """Timeline events are returned for an incident."""
        # Add an event first
        analyst_client.post(
            f'/api/v1/incidents/{sample_incident.id}/timeline/',
            {'event_type': 'analysis', 'description': 'Initial analysis'},
        )
        response = analyst_client.get(f'/api/v1/incidents/{sample_incident.id}/timeline/')
        assert response.status_code == 200
        assert len(response.data) >= 1

    def test_invalid_event_type_rejected(self, analyst_client, sample_incident):
        """Invalid event_type values are rejected."""
        response = analyst_client.post(
            f'/api/v1/incidents/{sample_incident.id}/timeline/',
            {'event_type': 'invalid_type', 'description': 'test'},
        )
        assert response.status_code == 400


class TestIncidentComments:
    """Tests for incident comments."""

    def test_add_comment(self, analyst_client, sample_incident):
        """Comments can be added to incidents."""
        response = analyst_client.post(
            f'/api/v1/incidents/{sample_incident.id}/comments/',
            {'content': 'Investigating the threat now.'},
        )
        assert response.status_code == 201
        assert response.data['content'] == 'Investigating the threat now.'

    def test_comment_requires_content(self, analyst_client, sample_incident):
        """Comments without content are rejected."""
        response = analyst_client.post(
            f'/api/v1/incidents/{sample_incident.id}/comments/',
            {},
        )
        assert response.status_code == 400


class TestIncidentSLA:
    """Tests for SLA calculation and tracking."""

    def test_sla_deadline_is_set_on_creation(self, db, analyst_client):
        """SLA deadline is automatically calculated based on severity."""
        response = analyst_client.post('/api/v1/incidents/', {
            'title': 'SLA Test Incident',
            'severity': 'critical',
        })
        assert response.status_code == 201

        from apps.incidents.models import Incident
        incident = Incident.objects.get(incident_id=response.data['incident_id'])
        assert incident.sla_deadline is not None
        assert incident.sla_minutes == 60  # Critical = 60 min

    def test_sla_deadline_for_high_severity(self, db, analyst_client):
        """High severity incidents get 240-minute SLA."""
        response = analyst_client.post('/api/v1/incidents/', {
            'title': 'High Severity Incident',
            'severity': 'high',
        })
        assert response.status_code == 201

        from apps.incidents.models import Incident
        incident = Incident.objects.get(incident_id=response.data['incident_id'])
        assert incident.sla_minutes == 240

    def test_sla_breached_flag_default_false(self, db, analyst_client):
        """New incidents have sla_breached=False."""
        response = analyst_client.post('/api/v1/incidents/', {
            'title': 'SLA Flag Test',
            'severity': 'low',
        })
        from apps.incidents.models import Incident
        incident = Incident.objects.get(incident_id=response.data['incident_id'])
        assert incident.sla_breached is False


class TestPlaybooks:
    """Tests for incident response playbooks."""

    def test_list_playbooks(self, analyst_client):
        """Playbooks can be listed."""
        from apps.incidents.models import Playbook

        Playbook.objects.create(
            title='Ransomware Response',
            category='Malware',
            steps_count=5,
        )
        response = analyst_client.get('/api/v1/incidents/playbooks/')
        assert response.status_code == 200
        assert len(response.data) >= 1

    def test_get_playbook_detail(self, analyst_client):
        """Playbook detail includes steps."""
        from apps.incidents.models import Playbook, PlaybookStep

        playbook = Playbook.objects.create(
            title='Phishing Triage',
            category='Phishing',
            steps_count=3,
        )
        PlaybookStep.objects.create(
            playbook=playbook, title='Step 1', description='Containment',
            initials='CT', order=1,
        )
        PlaybookStep.objects.create(
            playbook=playbook, title='Step 2', description='Analysis',
            initials='AN', order=2,
        )

        response = analyst_client.get(f'/api/v1/incidents/playbooks/{playbook.id}/')
        assert response.status_code == 200
        assert len(response.data['steps']) == 2
