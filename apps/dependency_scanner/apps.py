from django.apps import AppConfig


class DependencyScannerConfig(AppConfig):
    default_auto_field = 'django.db.models.BigAutoField'
    name = 'apps.dependency_scanner'
    verbose_name = 'Dependency Scanner'
