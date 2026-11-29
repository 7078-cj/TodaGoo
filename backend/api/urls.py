from django.urls import path, include


urlpatterns = [
     path('user/', include('api.api_urls.user_urls')),
     path('passenger/', include('api.api_urls.passenger_urls')),
     path('driver/', include('api.api_urls.driver_urls')),
     path('booking/', include('api.api_urls.booking_urls')),
     path('reports/', include('api.api_urls.reports_urls')),
     path('admin/', include('api.api_urls.admin_urls')),
     path('chat/', include('api.api_urls.chat_urls')),
]