from django.apps import AppConfig


class ApiConfig(AppConfig):
    default_auto_field = 'django.db.models.BigAutoField'
    name = 'api'

    def ready(self):
        import api.signals.booking_signals
        import api.signals.admin_signals
        import api.signals.passenger_signals
        import api.signals.driver_signals
        import api.signals.reports_signals
        import api.signals.chat_signals
        import api.signals.user_signals
        import api.signals.notifications_signals
        import api.signals.booking_availability_signals
        import api.signals.archive_signals
