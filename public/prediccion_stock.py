from pymongo import MongoClient
import pandas as pd
import numpy as np
from sklearn.linear_model import LinearRegression

# Conexión a MongoDB
cliente = MongoClient("mongodb://localhost:27017/")

# Base de datos
db = cliente["AbbaJireh"]

# Colección de ventas
ventas = db["ventas"]

print("✅ Conexión exitosa con MongoDB")