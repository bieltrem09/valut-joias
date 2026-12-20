from kokoro_onnx import Kokoro
import soundfile as sf, numpy as np, json
k=Kokoro("kokoro-v1.0.onnx","voices-v1.0.bin")
# (id, texto, pausa depois em s)
R=[("s1a","Seu cliente saiu feliz da loja...",0.25),
   ("s1b","e não deixou nenhuma avaliação.",0.3),
   ("s2a","Hoje, antes de comprar, todo mundo olha as estrelas no Google.",0.2),
   ("s2b","Quem tem mais avaliação, vende mais.",0.35),
   ("s3a","Por isso existe a placa NFC.",0.3),
   ("s3b","O cliente aproxima o celular, ou aponta a câmera no QR Code,",0.1),
   ("s3c","e cai direto na página de avaliação. Em dois segundos.",0.3),
   ("s4a","Mais avaliações.",0.12),("s4b","Nota mais alta.",0.12),("s4c","Mais clientes entrando pela porta.",0.4),
   ("s5a","E se você vende essas placas, o Básik séte é o seu painel completo.",0.3),
   ("s5b","Vendas e lucro do dia.",0.2),
   ("s5c","Cada cliente, e quantas avaliações a placa trouxe.",0.2),
   ("s5d","Controle de estoque, fornecedores e despesas.",0.2),
   ("s5e","E uma rota com os dez melhores comércios perto de você, pra visitar hoje.",0.35),
   ("s6a","Tudo isso, por apenas vinte e sete reais por mês.",0.35),
   ("s6b","Veja a demonstração, e assine pelo WhatsApp.",0.35),
   ("s6c","Básik séte. Sua venda de placas, no automático.",0.0)]
INI=0.35; t=INI; partes=[np.zeros(int(24000*INI))]; cues={}
for i,txt,p in R:
    a,sr=k.create(txt,voice="pm_alex",speed=1.15,lang="pt-br")
    # corta silêncio das pontas
    nz=np.where(np.abs(a)>0.01)[0]; a=a[max(0,nz[0]-240):nz[-1]+600]
    cues[i]=[round(t,3),round(t+len(a)/sr,3)]
    partes+= [a, np.zeros(int(sr*p))]; t+=len(a)/sr+p
v=np.concatenate(partes); sf.write("voz.wav",v,24000)
json.dump(cues,open("cues.json","w"),indent=1); print("total",round(t,2)); print(cues)
