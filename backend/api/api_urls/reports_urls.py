from django.urls import path
from ..api_views.reports_views import IncidentReportListCreateView, IncidentReportRetrieveUpdateView

urlpatterns = [
    path("", IncidentReportListCreateView.as_view(), name="incident-report-list-create"),
    path("<int:pk>/", IncidentReportRetrieveUpdateView.as_view(), name="incident-report-retrieve-update"),
]
