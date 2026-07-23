const express = require("express");
const cors = require("cors");
const path = require("path");
const { MongoClient, ObjectId } = require("mongodb");
require("dotenv").config();

const app = express();

const PORT = process.env.PORT || 3000;
const MONGODB_URI = process.env.MONGODB_URI;
const DB_NAME = process.env.DB_NAME || "abbaDB";

if (!MONGODB_URI) {
    console.error("❌ Falta MONGODB_URI en el archivo .env");
    process.exit(1);
}

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, "public")));

const client = new MongoClient(MONGODB_URI);

let db;

// =============================
// FUNCIONES AUXILIARES
// =============================

function texto(valor) {
    return String(valor ?? "").trim();
}

function numero(valor, defecto = 0) {
    const resultado = Number(valor);
    return Number.isFinite(resultado) ? resultado : defecto;
}

function idValido(id) {
    return ObjectId.isValid(texto(id));
}

// =============================
// PÁGINA PRINCIPAL
// =============================

app.get("/", (req, res) => {
    res.sendFile(
        path.join(__dirname, "public", "inventario.html")
    );
});

// =============================
// ESTADO DEL SERVIDOR
// =============================

app.get("/api/status", async (req, res) => {
    try {
        await db.command({ ping: 1 });

        res.json({
            success: true,
            mensaje: "Servidor y MongoDB funcionando correctamente"
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            mensaje: "Error de conexión con MongoDB",
            detalle: error.message
        });
    }
});

// =============================
// PRODUCTOS
// =============================

app.get("/productos", async (req, res) => {
    try {
        const productos = await db
            .collection("productos")
            .find()
            .sort({ nombre: 1 })
            .toArray();

        res.json(productos);
    } catch (error) {
        res.status(500).json({
            mensaje: "Error al obtener productos",
            detalle: error.message
        });
    }
});

app.post("/productos", async (req, res) => {
    try {
        const nombre = texto(req.body.nombre);
        const precio = numero(req.body.precio);
        const stock = numero(req.body.stock);
        const stockMinimo = numero(req.body.stockMinimo, 3);

        if (!nombre) {
            return res.status(400).json({
                mensaje: "El nombre del producto es obligatorio"
            });
        }

        if (precio < 0 || stock < 0 || stockMinimo < 0) {
            return res.status(400).json({
                mensaje: "Precio y stock no pueden ser negativos"
            });
        }

        const producto = {
            nombre,
            marca: texto(req.body.marca),
            categoria: texto(req.body.categoria),
            precio,
            stock,
            stockMinimo,
            fechaIngreso: new Date(),
            actualizadoEn: new Date()
        };

        const resultado = await db
            .collection("productos")
            .insertOne(producto);

        res.status(201).json({
            mensaje: "Producto creado correctamente",
            id: resultado.insertedId,
            producto: {
                _id: resultado.insertedId,
                ...producto
            }
        });
    } catch (error) {
        res.status(500).json({
            mensaje: "Error al crear producto",
            detalle: error.message
        });
    }
});

app.put("/productos/:id", async (req, res) => {
    try {
        const id = texto(req.params.id);

        if (!idValido(id)) {
            return res.status(400).json({
                mensaje: "ID de producto inválido"
            });
        }

        const cambios = {};

        if (req.body.nombre !== undefined) {
            cambios.nombre = texto(req.body.nombre);
        }

        if (req.body.marca !== undefined) {
            cambios.marca = texto(req.body.marca);
        }

        if (req.body.categoria !== undefined) {
            cambios.categoria = texto(req.body.categoria);
        }

        if (req.body.precio !== undefined) {
            cambios.precio = numero(req.body.precio);
        }

        if (req.body.stock !== undefined) {
            cambios.stock = numero(req.body.stock);
        }

        if (req.body.stockMinimo !== undefined) {
            cambios.stockMinimo = numero(req.body.stockMinimo, 3);
        }

        cambios.actualizadoEn = new Date();

        const resultado = await db
            .collection("productos")
            .updateOne(
                { _id: new ObjectId(id) },
                { $set: cambios }
            );

        if (resultado.matchedCount === 0) {
            return res.status(404).json({
                mensaje: "Producto no encontrado"
            });
        }

        res.json({
            mensaje: "Producto actualizado correctamente"
        });
    } catch (error) {
        res.status(500).json({
            mensaje: "Error al actualizar producto",
            detalle: error.message
        });
    }
});

app.delete("/productos/:id", async (req, res) => {
    try {
        const id = texto(req.params.id);

        if (!idValido(id)) {
            return res.status(400).json({
                mensaje: "ID de producto inválido"
            });
        }

        const resultado = await db
            .collection("productos")
            .deleteOne({
                _id: new ObjectId(id)
            });

        if (resultado.deletedCount === 0) {
            return res.status(404).json({
                mensaje: "Producto no encontrado"
            });
        }

        res.json({
            mensaje: "Producto eliminado correctamente"
        });
    } catch (error) {
        res.status(500).json({
            mensaje: "Error al eliminar producto",
            detalle: error.message
        });
    }
});

// =============================
// CLIENTES
// =============================

app.get("/clientes", async (req, res) => {
    try {
        const clientes = await db
            .collection("clientes")
            .find()
            .sort({ nombre: 1 })
            .toArray();

        res.json(clientes);
    } catch (error) {
        res.status(500).json({
            mensaje: "Error al obtener clientes",
            detalle: error.message
        });
    }
});

app.post("/clientes", async (req, res) => {
    try {
        const nombre = texto(req.body.nombre);

        if (!nombre) {
            return res.status(400).json({
                mensaje: "El nombre del cliente es obligatorio"
            });
        }

        const cliente = {
            nombre,
            telefono: texto(req.body.telefono),
            correo: texto(req.body.correo),
            direccion: texto(req.body.direccion),
            fecha: new Date(),
            actualizadoEn: new Date()
        };

        const resultado = await db
            .collection("clientes")
            .insertOne(cliente);

        res.status(201).json({
            mensaje: "Cliente registrado correctamente",
            id: resultado.insertedId,
            cliente: {
                _id: resultado.insertedId,
                ...cliente
            }
        });
    } catch (error) {
        res.status(500).json({
            mensaje: "Error al registrar cliente",
            detalle: error.message
        });
    }
});

app.put("/clientes/:id", async (req, res) => {
    try {
        const id = texto(req.params.id);

        if (!idValido(id)) {
            return res.status(400).json({
                mensaje: "ID de cliente inválido"
            });
        }

        const cambios = {
            nombre: texto(req.body.nombre),
            telefono: texto(req.body.telefono),
            correo: texto(req.body.correo),
            direccion: texto(req.body.direccion),
            actualizadoEn: new Date()
        };

        const resultado = await db
            .collection("clientes")
            .updateOne(
                { _id: new ObjectId(id) },
                { $set: cambios }
            );

        if (resultado.matchedCount === 0) {
            return res.status(404).json({
                mensaje: "Cliente no encontrado"
            });
        }

        res.json({
            mensaje: "Cliente actualizado correctamente"
        });
    } catch (error) {
        res.status(500).json({
            mensaje: "Error al actualizar cliente",
            detalle: error.message
        });
    }
});

app.delete("/clientes/:id", async (req, res) => {
    try {
        const id = texto(req.params.id);

        if (!idValido(id)) {
            return res.status(400).json({
                mensaje: "ID de cliente inválido"
            });
        }

        const resultado = await db
            .collection("clientes")
            .deleteOne({
                _id: new ObjectId(id)
            });

        if (resultado.deletedCount === 0) {
            return res.status(404).json({
                mensaje: "Cliente no encontrado"
            });
        }

        res.json({
            mensaje: "Cliente eliminado correctamente"
        });
    } catch (error) {
        res.status(500).json({
            mensaje: "Error al eliminar cliente",
            detalle: error.message
        });
    }
});

// =============================
// VENTAS
// =============================

app.get("/ventas", async (req, res) => {
    try {
        const ventas = await db
            .collection("ventas")
            .find()
            .sort({ fecha: -1 })
            .toArray();

        res.json(ventas);
    } catch (error) {
        res.status(500).json({
            mensaje: "Error al obtener ventas",
            detalle: error.message
        });
    }
});

app.post("/ventas", async (req, res) => {
    let productoId;
    let cantidad;
    let stockDescontado = false;

    try {
        productoId = texto(req.body.productoId);
        cantidad = Number(req.body.cantidad);

        if (!idValido(productoId)) {
            return res.status(400).json({
                mensaje: "Producto inválido"
            });
        }

        if (!Number.isInteger(cantidad) || cantidad <= 0) {
            return res.status(400).json({
                mensaje: "La cantidad debe ser un entero mayor que cero"
            });
        }

        const producto = await db
            .collection("productos")
            .findOne({
                _id: new ObjectId(productoId)
            });

        if (!producto) {
            return res.status(404).json({
                mensaje: "Producto no encontrado"
            });
        }

        const stockActual = numero(producto.stock);

        if (stockActual < cantidad) {
            return res.status(400).json({
                mensaje: `Stock insuficiente. Disponible: ${stockActual}`
            });
        }

        const resultadoStock = await db
            .collection("productos")
            .updateOne(
                {
                    _id: new ObjectId(productoId),
                    stock: { $gte: cantidad }
                },
                {
                    $inc: {
                        stock: -cantidad
                    },
                    $set: {
                        actualizadoEn: new Date()
                    }
                }
            );

        if (resultadoStock.modifiedCount === 0) {
            return res.status(400).json({
                mensaje: "No se pudo descontar el stock"
            });
        }

        stockDescontado = true;

        const precioEnviado = numero(req.body.precioUnitario);
        const precioUnitario =
            precioEnviado > 0
                ? precioEnviado
                : numero(producto.precio);

        const venta = {
            productoId,
            productoNombre:
                texto(req.body.productoNombre) ||
                texto(producto.nombre),
            clienteId: idValido(req.body.clienteId)
                ? texto(req.body.clienteId)
                : null,
            clienteNombre:
                texto(req.body.clienteNombre) ||
                "Cliente general",
            cantidad,
            precioUnitario,
            total: cantidad * precioUnitario,
            fecha: new Date()
        };

        const resultadoVenta = await db
            .collection("ventas")
            .insertOne(venta);

        res.status(201).json({
            mensaje: "Venta registrada correctamente",
            id: resultadoVenta.insertedId,
            venta: {
                _id: resultadoVenta.insertedId,
                ...venta
            }
        });
    } catch (error) {
        console.error("Error al registrar venta:", error);

        if (
            stockDescontado &&
            idValido(productoId) &&
            Number.isInteger(cantidad)
        ) {
            try {
                await db
                    .collection("productos")
                    .updateOne(
                        {
                            _id: new ObjectId(productoId)
                        },
                        {
                            $inc: {
                                stock: cantidad
                            }
                        }
                    );
            } catch (errorRollback) {
                console.error(
                    "Error al recuperar stock:",
                    errorRollback
                );
            }
        }

        res.status(500).json({
            mensaje: "Error al registrar venta",
            detalle: error.message
        });
    }
});

// =============================
// DASHBOARD
// =============================

app.get("/dashboard", async (req, res) => {
    try {
        const productos = await db
            .collection("productos")
            .find()
            .toArray();

        const ventas = await db
            .collection("ventas")
            .find()
            .sort({ fecha: -1 })
            .toArray();

        const totalProductos = productos.length;

        const valorInventario = productos.reduce(
            (total, producto) =>
                total +
                numero(producto.precio) *
                    numero(producto.stock),
            0
        );

        const stockBajo = productos.filter(
            (producto) =>
                numero(producto.stock) <=
                numero(producto.stockMinimo, 3)
        ).length;

        const ingresosTotales = ventas.reduce(
            (total, venta) =>
                total + numero(venta.total),
            0
        );

        res.json({
            totalProductos,
            valorInventario,
            stockBajo,
            totalVentas: ventas.length,
            ingresosTotales,
            productos,
            ventas
        });
    } catch (error) {
        res.status(500).json({
            mensaje: "Error al cargar el dashboard",
            detalle: error.message
        });
    }
});

// =============================
// RUTA NO ENCONTRADA
// =============================

app.use((req, res) => {
    res.status(404).json({
        mensaje: `Ruta no encontrada: ${req.method} ${req.originalUrl}`
    });
});

// =============================
// INICIAR SERVIDOR
// =============================

async function iniciarServidor() {
    try {
        await client.connect();

        db = client.db(DB_NAME);

        await db.command({ ping: 1 });

        console.log("======================================");
        console.log("🔥 SERVIDOR ABBA MUSIC 🔥");
        console.log("✅ Conectado a MongoDB Atlas");
        console.log(`🗄️ Base de datos: ${DB_NAME}`);
        console.log("======================================");

     app.listen(PORT, "0.0.0.0", () => {
    console.log(`🚀 Servidor ejecutándose en el puerto ${PORT}`);
});
    } catch (error) {
        console.error("❌ Error al iniciar el servidor:");
        console.error(error.message);
        process.exit(1);
    }
}

iniciarServidor();