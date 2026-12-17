class SocketIOError(Exception): ...
class ConnectionError(SocketIOError): ...  # noqa: A001 -- the library's own name
class ConnectionRefusedError(ConnectionError): ...  # noqa: A001 -- the library's own name
class TimeoutError(SocketIOError): ...  # noqa: A001 -- the library's own name
