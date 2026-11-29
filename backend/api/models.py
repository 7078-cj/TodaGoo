
from django.db import models
from .api_models.user_models import *
from django.contrib.auth.models import User
#import the models here in nested folder to migrate


from .features.passenger.models import *
from .features.driver.models import *
from .api_models.booking_models import *
from .api_models.reports_models import *
from .api_models.admin_models import *
from .api_models.chat_models import *
