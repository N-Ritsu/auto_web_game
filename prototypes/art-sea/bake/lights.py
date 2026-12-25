from kit import *
def night(front=170,key=3.4,fill=1.0,t=(0,0,0)):
    """月夜の光：右奥の月（冷たい縁の光）、手前の弱い暖色、下からの海の照り返し"""
    world('#4a5f8c',fill)
    light('SUN',(4,4,9),key,'#dfe8ff',.06)
    light('AREA',(t[0]-5,-8,6),front*3.2,'#f3dcc8',6,t)
    light('AREA',(t[0],-4,-3),50,'#2f8f9c',5,t)
