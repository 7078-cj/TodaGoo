from django.urls import path
from ..api_views.reports_views import IncidentReportListCreateView, IncidentReportRetrieveUpdateView, UserReportsView

urlpatterns = [
    path("", IncidentReportListCreateView.as_view(), name="incident-report-list-create"),
    path("<int:pk>/", IncidentReportRetrieveUpdateView.as_view(), name="incident-report-retrieve-update"),
    path("user/<int:pk>/", UserReportsView.as_view(), name="user-reports"),
]
