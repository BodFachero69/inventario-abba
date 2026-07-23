from pymongo import MongoClient

# conexión MongoDB
cliente = MongoClient("mongodb://localhost:27017/")

# base de datos
db = cliente["abba_jireh"]

# colección
coleccion = db["productos"]

# mostrar documentos
for producto in coleccion.find():
    print(producto)

print("Conexión exitosa con MongoDB")