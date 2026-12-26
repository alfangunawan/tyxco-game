import sys; from PIL import Image
o,n,w=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]); f=sys.argv[4:]; im=[Image.open('../foto/'+x+'.jpg') for x in f]; im=[i.resize((w,int(i.height*w/i.width)),Image.LANCZOS) for i in im]; h=max(i.height for i in im); r=-(-len(im)//n); a=Image.new('RGB',(n*w,r*h))
for k,i in enumerate(im): a.paste(i,(k%n*w,k//n*h))
a.save('../foto/'+o+'.jpg',quality=90)
