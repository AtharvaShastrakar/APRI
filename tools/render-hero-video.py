import numpy as np, subprocess, math, os
from PIL import Image, ImageDraw, ImageFilter
import sys, os
SRC=os.path.join(os.path.dirname(__file__),'..','assets','hero-furnace.png')
base=np.asarray(Image.open(SRC).convert('RGB')).astype(np.float32)
H,W,_=base.shape; FPS=30; T=14.0; N=int(T*FPS)
rng=np.random.default_rng(7)
L=base.mean(2); r,g,b=base[...,0],base[...,1],base[...,2]
heat=np.clip((L-140)/100,0,1)*np.clip((r-b)/120,0,1)
heat=np.asarray(Image.fromarray((heat*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(6))).astype(np.float32)/255
yy,xx=np.mgrid[0:H,0:W].astype(np.float32)
cx,cy=1165,430
rad=np.exp(-(((xx-cx)/320)**2+((yy-cy)/260)**2))
# smoke texture: tileable noise
def tile_noise(h,w,scale):
    n=rng.random((h//scale+1,w//scale+1)).astype(np.float32); n[-1]=n[0]; n[:,-1]=n[:,0]
    return np.asarray(Image.fromarray((n*255).astype(np.uint8)).resize((w,h),Image.BICUBIC)).astype(np.float32)/255
smk=0.6*tile_noise(H,W,90)+0.4*tile_noise(H,W,40)
smoke_mask=np.clip(1-((xx-1150)/520)**2-((yy-180)/420)**2,0,1)*np.clip((L-60)/120,0,1)
# sparks
NP=200; T_frames=N
ks=rng.integers(6,15,NP); life=T/ks
ox=rng.normal(1165,22,NP); oy=rng.uniform(370,500,NP)
ang=rng.uniform(-math.pi*0.95,-math.pi*0.05,NP); sp=rng.uniform(60,210,NP)
vx=np.cos(ang)*sp; vy=np.sin(ang)*sp*1.1; ph=rng.uniform(0,1,NP)
size=rng.uniform(1.0,2.6,NP)
def frame(i):
    t=i/FPS; p=2*math.pi*t/T
    img=base.copy()
    shimmer=1+0.16*heat*(0.5+0.5*np.sin(0.06*yy-0.01*xx-2*p))
    img*=shimmer[...,None]
    fl=0.035+0.02*math.sin(3*p)+0.012*math.sin(5*p+1.3)
    img+=np.array([255,128,38],np.float32)*(fl*rad)[...,None]
    off=int((t/T)*H)%H
    s=np.roll(smk,-off,axis=0); s2=np.roll(smk[:, ::-1],-(int((t/T)*W)%W),axis=1)
    sm=(0.55*s+0.45*s2)*smoke_mask
    img=img*(1-0.12*sm[...,None])+np.array([150,90,55],np.float32)*(0.12*sm)[...,None]
    # sparks
    ov=Image.new('RGB',(W,H),(0,0,0)); d=ImageDraw.Draw(ov)
    a=((t/life)+ph)%1.0; tt=a*life
    x=ox+vx*tt; y=oy+vy*tt+0.5*230*tt**2
    x0=x-vx*0.03; y0=y-(vy+230*tt)*0.03
    for k in range(NP):
        bri=0.7*(1-a[k])**1.5
        if bri<0.03: continue
        c=(int(255*bri),int(200*bri),int(110*bri))
        d.line([(x0[k],y0[k]),(x[k],y[k])],fill=c,width=max(1,int(size[k])))
    glow=ov.filter(ImageFilter.GaussianBlur(3))
    sp_=np.asarray(ov).astype(np.float32)+0.9*np.asarray(glow).astype(np.float32)
    img+=sp_
    img=np.clip(img*0.86,0,255).astype(np.uint8)
    # slow push-in about pour point
    z=1+0.03*(0.5-0.5*math.cos(p))
    im=Image.fromarray(img); w2,h2=W/z,H/z; px,py=1050,380
    left=px-(px)*(w2/W); top=py-(py)*(h2/H)
    im=im.resize((W,H),Image.BICUBIC,box=(left,top,left+w2,top+h2))
    return im
if __name__=='__main__':
    import sys
    if sys.argv[1]=='preview':
        for i in (0,90,200,330): frame(i).save(f'preview_{i}.jpg',quality=90)
    else:
        out='hero_tmp.mp4'
        pr=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-c:v','libx264','-preset','veryfast','-crf','24','-pix_fmt','yuv420p','-movflags','+faststart','-an',out],stdin=subprocess.PIPE)
        for i in range(N): pr.stdin.write(frame(i).tobytes())
        pr.stdin.close(); pr.wait()
        if pr.returncode==0: os.replace(out,'hero.mp4'); print('done',os.path.getsize('hero.mp4'))
