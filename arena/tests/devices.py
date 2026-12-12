import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent.parent))
from windows_multikey import Seats

seats=Seats()
assert seats.button(123,ord('A'),True) is None
for i in range(4):
    assert seats.button(100+i,ord('J'),True)==(i,32,1)
    assert seats.button(100+i,ord('J'),False)==(i,0,0)
    assert seats.button(100+i,ord('D'),True)==(i,2,0)
assert seats.button(104,ord('J'),True) is None
assert seats.button(103,ord('D'),False)==(3,0,0)
assert seats.button(102,32,True)==(2,18,0)
assert seats.button(102,ord('U'),True)==(2,530,0)
assert seats.masks == [2,2,530,0]
print('4 keyboards, matching keys, release isolation, simultaneous actions OK')
