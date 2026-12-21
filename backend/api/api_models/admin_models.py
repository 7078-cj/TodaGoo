from django.db import models
from django.contrib.gis.db import models as geomodels
from django.db.models.functions import Lower

class RegisteredToda(models.Model):
    toda_number = models.CharField(max_length=20, unique=True, help_text="Unique identifier for the registered Toda")
    driver_name = models.CharField(max_length=100)
    vehicle_plate = models.CharField(max_length=20, unique=True, help_text="Vehicle plate number")
    registration_date = models.DateTimeField()
    toda=models.ForeignKey('Toda', on_delete=models.PROTECT, related_name='drivers')

    def __str__(self):
        return f"{self.toda_number} - {self.driver_name}"

    class Meta:
        ordering = [Lower("toda__name"), Lower("driver_name"), "toda_number"]
    
class Toda(models.Model):
    name = models.CharField(max_length=100)
    area = geomodels.PolygonField()
    base_fare = models.IntegerField()
    color = models.CharField(max_length=7)  
    prefix = models.CharField(max_length=2, default='00', unique=True)
    created_at = models.DateTimeField(auto_now_add=True)

class TodaStation(models.Model):
    name = models.CharField(max_length=100)
    location = geomodels.PointField()
    toda = models.ForeignKey(Toda, on_delete=models.PROTECT, related_name='stations')

class BookingSettings(models.Model):
    night_fare_multiplier = models.FloatField(default=1.5)
    night_fare_start_time = models.TimeField(default='22:00:00')
    night_fare_multiplier_end_time = models.TimeField(default='05:00:00')
    is_night_fare_enabled = models.BooleanField(default=False)