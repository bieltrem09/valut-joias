import json, base64, urllib.request, sys, os
key=open(os.path.expanduser(sys.argv[1])).read().strip(); voz=sys.argv[2]; saida=sys.argv[3]
SEG=[("s1a","Seu cliente saiu feliz da loja..."),("s1b","e não deixou nenhuma avaliação."),
 ("s2a","Hoje, antes de comprar, todo mundo olha as estrelas no Google."),("s2b","Quem tem mais avaliação, vende mais."),
 ("s3a","Por isso existe a placa NFC."),("s3b","O cliente aproxima o celular, ou aponta a câmera no QR Code,"),
 ("s3c","e cai direto na página de avaliação. Em dois segundos."),
 ("s4a","Mais avaliações."),("s4b","Nota mais alta."),("s4c","Mais clientes entrando pela porta."),
 ("s5a","E se você vende essas placas, o Básik sete é o seu painel completo."),("s5b","Vendas e lucro do dia."),
 ("s5c","Cada cliente, e quantas avaliações a placa trouxe."),("s5d","Controle de estoque, fornecedores e despesas."),
 ("s5e","E uma rota com os dez melhores comércios perto de você, pra visitar hoje."),
 ("s6a","Tudo isso, por apenas vinte e sete reais por mês."),("s6b","Veja a demonstração, e assine pelo WhatsApp."),
 ("s6c","Básik sete. Sua venda de placas, no automático.")]
texto=""; ini={}
for i,s in SEG:
    if texto: texto+=" "
    ini[i]=len(texto); texto+=s
body={"text":texto,"model_id":"eleven_multilingual_v2","voice_settings":{"stability":0.4,"similarity_boost":0.8,"style":0.35,"use_speaker_boost":True,"speed":1.05}}
req=urllib.request.Request(f"https://api.elevenlabs.io/v1/text-to-speech/{voz}/with-timestamps?output_format=mp3_44100_128",data=json.dumps(body).encode(),headers={"xi-api-key":key,"Content-Type":"application/json"})
try: r=json.load(urllib.request.urlopen(req,timeout=180))
except urllib.error.HTTPError as e: print("ERRO",e.code,e.read()[:400].decode()); sys.exit(1)
open(saida+".mp3","wb").write(base64.b64decode(r["audio_base64"]))
al=r.get("normalized_alignment") or r["alignment"]
st=al["character_start_times_seconds"]; en=al["character_end_times_seconds"]
fim={}; ids=[i for i,_ in SEG]
for k,(i,s) in enumerate(SEG):
    a=ini[i]; b=a+len(s)-1
    ini_t=st[min(a,len(st)-1)]; fim_t=en[min(b,len(en)-1)]
    fim[i]=[round(ini_t,3),round(fim_t,3)]
json.dump(fim,open(saida+"-cues.json","w"),indent=1); print("ok",len(texto),"caracteres; fim",fim["s6c"][1])
