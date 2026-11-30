from django.core.cache import cache

from .pickup_proximity import is_near_pickup
from ..api_models.booking_models import Booking
from .logs import log_driver_nearby
from ..api_models.user_models import Notification
from ..utils.user_utils import create_notification
from ..features.notifications.chat_presence import is_chat_open

DRIVER_NEARBY_FLAG_TIMEOUT = 60 * 60 * 24


def notify_booking_accepted(booking):
    create_notification(
        booking.passenger.user,
        f"Your booking #{booking.id} was accepted by {booking.driver.user.username}.",
        type=Notification.Type.BOOKING_ACCEPTED,
        booking=booking,
    )


def notify_booking_cancelled(booking):
    """Tell the driver the passenger cancelled the accepted ride (before pickup)."""
    if booking.driver_id is None:
        return
    create_notification(
        booking.driver.user,
        f"Booking #{booking.id} was cancelled by the passenger.",
        type=Notification.Type.BOOKING_CANCELLED,
        booking=booking,
    )


def notify_if_driver_nearby(booking_id, lat, lng):
    flag = f"booking_{booking_id}_driver_nearby_notified"
    # runs on every location update, so skip the DB once the passenger was told
    if cache.get(flag):
        return False

    try:
        booking = Booking.objects.select_related("passenger__user").get(id=booking_id)
    except Booking.DoesNotExist:
        return False

    # only before pickup; once the ride starts the passenger is already on board
    if booking.status != Booking.Status.ACCEPTED:
        return False

    if not is_near_pickup(booking, lat, lng):
        return False

    # cache.add is atomic: only the first location update inside the radius notifies
    if not cache.add(flag, True, DRIVER_NEARBY_FLAG_TIMEOUT):
        return False

    create_notification(
        booking.passenger.user,
        "Your driver is near your pickup location.",
        type=Notification.Type.DRIVER_NEARBY,
        booking=booking,
    )
    log_driver_nearby(booking)
    return True


# statuses the reporter is told about, and how the message words them
NOTIFIED_REPORT_STATUSES = {
    "relayed_to_mdrrmo": "relayed to MDRRMO",
    "resolved": "resolved",
    "dismissed": "dismissed",
}


def notify_report_status_changed(report, previous_status):
    """Tell the reporter when their report is relayed to MDRRMO, resolved or dismissed."""
    if report.status == previous_status or report.status not in NOTIFIED_REPORT_STATUSES:
        return
    if report.reported_by_id is None:
        return

    create_notification(
        report.reported_by,
        f"Your report #IR-{report.id:03d} ({report.get_incident_types_display().lower()}) was "
        f"{NOTIFIED_REPORT_STATUSES[report.status]}.",
        type=Notification.Type.REPORT_UPDATE,
        booking=report.booking,
        report=report,
    )


def notify_new_message(message):
    if is_chat_open(message.booking_id, message.receiver_id):
        return

    create_notification(
        message.receiver,
        f"New message from {message.sender.username}: {message.message[:80]}",
        type=Notification.Type.NEW_MESSAGE,
        booking=message.booking,
    )
