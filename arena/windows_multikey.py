"""Optional local Windows player. Each physical keyboard is one 11-button gamepad.

Only the foreground game window receives device messages. No hooks, background
input, text capture, persistence of device IDs or network bridge.
"""
import sys
from pathlib import Path

BUTTONS = {ord(c):i for i,c in enumerate('ADWS JKLIUO')}


class Seats:
    def __init__(self):
        self.devices = {}
        self.masks = [0]*2

    def button(self, device, code, down):
        if not device or code not in BUTTONS:
            return None
        joined = False
        if device not in self.devices:
            if not down or code != ord('J') or len(self.devices) >= len(self.masks):
                return None
            self.devices[device] = len(self.devices)
            joined = True
        seat = self.devices[device]
        before = self.masks[seat]
        flag = 1 << BUTTONS[code]
        after = before | flag if down else before & ~flag
        if after == before:
            return None
        self.masks[seat] = after
        return seat, after, int(joined)


def main():
    if sys.platform != 'win32':
        raise SystemExit('This optional player requires Windows. Open Rift-Rumble.html for browser mode.')
    import ctypes as C
    from ctypes import wintypes as W
    from PySide6.QtCore import QUrl, QTimer
    from PySide6.QtWidgets import QApplication, QMainWindow
    from PySide6.QtWebEngineWidgets import QWebEngineView

    class Device(C.Structure):
        _fields_ = [('page', W.USHORT), ('usage', W.USHORT), ('flags', W.DWORD), ('window', W.HWND)]

    class Header(C.Structure):
        _fields_ = [('kind', W.DWORD), ('size', W.DWORD), ('device', W.HANDLE), ('param', W.WPARAM)]

    class Packet(C.Structure):
        _fields_ = [('header', Header), ('scan', W.USHORT), ('flags', W.USHORT),
                    ('reserved', W.USHORT), ('vk', W.USHORT), ('msg', W.UINT), ('extra', W.ULONG)]

    user32 = C.WinDLL('user32', use_last_error=True)
    register = user32.RegisterRawInputDevices
    register.argtypes = [C.POINTER(Device), W.UINT, W.UINT]
    register.restype = W.BOOL
    get_packet = user32.GetRawInputData
    get_packet.argtypes = [W.HANDLE, W.UINT, C.c_void_p, C.POINTER(W.UINT), W.UINT]
    get_packet.restype = W.UINT
    user32.GetForegroundWindow.restype = W.HWND
    app = QApplication(sys.argv)

    class LocalGame(QMainWindow):
        def __init__(self):
            super().__init__()
            self.ready = False
            self.seats = Seats()
            self.view = QWebEngineView(self)
            self.setCentralWidget(self.view)
            self.setWindowTitle('RIFT RUMBLE   /   Press J on each keyboard to join')
            self.resize(1440, 870)
            self.setMinimumSize(860, 540)
            self.page = self.view.page()
            self.page.settings().setAttribute(self.page.settings().WebAttribute.FullScreenSupportEnabled, True)
            self.page.fullScreenRequested.connect(self.fullscreen)
            self.view.loadFinished.connect(self.loaded)
            self.view.load(QUrl.fromLocalFile(str(Path(__file__).with_name('Rift-Rumble.html').resolve())))
            self.timer = QTimer(self)
            self.timer.timeout.connect(self.unfocus)
            self.timer.start(100)

        def fullscreen(self, request):
            request.accept()
            if request.toggleOn():
                self.showFullScreen()
            else:
                self.showNormal()

        def loaded(self, ok):
            self.ready = False
            if not ok:
                return
            self.window_id = int(self.winId())
            # Standard foreground-only keyboard delivery to this application.
            d = Device(1, 6, 0, self.window_id)
            if not register(C.byref(d),1,C.sizeof(d)):
                self.setWindowTitle('Keyboard splitting unavailable - browser controls active')
                return
            self.seats = Seats()
            self.ready = True
            self.page.runJavaScript('window.rrKeyboard?.(-1,0,0)')

        def send(self, seat, mask, joined):
            self.page.runJavaScript('window.rrKeyboard?.(%d,%d,%d)' % (seat, mask, joined))

        def unfocus(self):
            if self.ready and user32.GetForegroundWindow() != self.window_id:
                for i, mask in enumerate(self.seats.masks):
                    if mask:
                        self.seats.masks[i] = 0
                        self.send(i, 0, 0)

        def nativeEvent(self, kind, message):
            if getattr(self, 'ready', False):
                event = W.MSG.from_address(int(message))
                if (event.message == 0xFF and event.wParam == 0 and
                        user32.GetForegroundWindow() == self.window_id):
                    packet = Packet()
                    n = W.UINT(C.sizeof(packet))
                    got = get_packet(event.lParam, 0x10000003, C.byref(packet), C.byref(n), C.sizeof(Header))
                    if got == C.sizeof(packet) and packet.header.kind == 1:
                        change = self.seats.button(packet.header.device, packet.vk, not (packet.flags & 1))
                        if change:
                            self.send(*change)
            return super().nativeEvent(kind, message)

    window = LocalGame()
    window.show()
    sys.exit(app.exec())


if __name__ == '__main__':
    main()
