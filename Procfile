web: daphne -b 0.0.0.0 -p 8000 cybersandbox.asgi:application
worker-high: celery -A cybersandbox worker -Q high_priority -c 4 -l info
worker-medium: celery -A cybersandbox worker -Q medium_priority -c 2 -l info
worker-low: celery -A cybersandbox worker -Q low_priority -c 1 -l info
worker-beat: celery -A cybersandbox beat -l info --scheduler django_celery_beat.schedulers:DatabaseScheduler
