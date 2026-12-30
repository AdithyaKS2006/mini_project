from django.apps import AppConfig

class MlEngineConfig(AppConfig):
    default_auto_field = 'django.db.models.BigAutoField'
    name = 'apps.ml_engine'
    verbose_name = 'ML Engine'
    
    def ready(self):
        # Load models when Django starts (not during migrations)
        import sys
        if 'runserver' in sys.argv or 'daphne' in sys.argv or 'gunicorn' in sys.argv:
            from apps.ml_engine.model_registry import registry
            try:
                registry.load_all()
            except Exception as e:
                import logging
                logging.getLogger(__name__).error(f"ML model loading failed: {e}")
