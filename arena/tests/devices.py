import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent.parent))
from windows_multikey import Seats

seats=Seats()
assert seats.button(123,ord('A'),True) is None
for i in range(2):
    assert seats.button(100+i,ord('J'),True)==(i,32,1)
    assert seats.button(100+i,ord('J'),False)==(i,0,0)
    assert seats.button(100+i,ord('D'),True)==(i,2,0)
assert seats.button(102,ord('J'),True) is None
assert seats.button(101,ord('D'),False)==(1,0,0)
assert seats.button(100,32,True)==(0,18,0)
assert seats.button(100,ord('U'),True)==(0,530,0)
assert seats.masks == [530,0]
assert seats.button(100,ord('O'),True)==(0,1554,0)
assert seats.button(101,ord('O'),True)==(1,1024,0)
assert seats.button(100,ord('O'),False)==(0,530,0)
assert seats.masks == [530,1024]
assert seats.button(101,ord('O'),False)==(1,0,0)
print('2 keyboards, matching keys, release isolation, simultaneous actions OK')
