from dishka import Provider, Scope, provide  # pyright: ignore[reportUnknownVariableType] -- dishka's `provide` overloads are partly untyped

from app.modules.notifications.repository import PushDeviceRepository
from app.modules.notifications.service import NotificationService


class NotificationsProvider(Provider):
    scope = Scope.REQUEST

    repository = provide(PushDeviceRepository)
    service = provide(NotificationService)
