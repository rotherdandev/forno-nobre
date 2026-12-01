const express = require("express");
const path = require("path");
const { DatabaseSync } = require("node:sqlite");

const app = express();
const PORTA = 3010;

app.use(express.json());
app.use(express.static(__dirname));

// Banco de dados da pizzaria
const db = new DatabaseSync(
    path.join(__dirname, "forno-nobre.db")
);

// Criação das tabelas
db.exec(`
    CREATE TABLE IF NOT EXISTS produtos (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        nome TEXT NOT NULL,
        descricao TEXT NOT NULL,
        preco REAL NOT NULL,
        imagem TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS pedidos (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        itens TEXT NOT NULL,
        total REAL NOT NULL,
        data DATETIME DEFAULT CURRENT_TIMESTAMP
    );
`);

// Cardápio atualizado da Forno Nobre
const cardapio = [
    {
        nome: "Pizza de Mussarela",
        descricao: "Molho de tomate, mussarela, tomate e orégano.",
        preco: 35.00,
        imagem: "https://images.unsplash.com/photo-1579751626657-72bc17010498?w=700"
    },
    {
        nome: "Pizza de Calabresa",
        descricao: "Calabresa fatiada, cebola, mussarela e orégano.",
        preco: 39.00,
        imagem: "https://images.unsplash.com/photo-1628840042765-356cda07504e?w=700"
    },
    {
        nome: "Frango com Catupiry",
        descricao: "Frango desfiado, catupiry, mussarela e orégano.",
        preco: 45.00,
        imagem: "https://images.unsplash.com/photo-1513104890138-7c749659a591?w=700"
    },
    {
        nome: "Pizza Portuguesa",
        descricao: "Presunto, ovos, cebola, azeitona, mussarela e orégano.",
        preco: 44.00,
        imagem: "https://images.unsplash.com/photo-1593560708920-61dd98c46a4e?w=700"
    },
    {
        nome: "Pizza Quatro Queijos",
        descricao: "Mussarela, provolone, parmesão e gorgonzola.",
        preco: 48.00,
        imagem: "https://images.unsplash.com/photo-1571407970349-bc81e7e96d47?w=700"
    },
    {
        nome: "Pizza de Chocolate",
        descricao: "Chocolate cremoso com cobertura de chocolate.",
        preco: 42.00,
        imagem: "https://images.unsplash.com/photo-1579751626657-72bc17010498?w=700"
    }
];

// Atualiza o cardápio sempre que o servidor inicia.
// Os pedidos já registrados são preservados.
db.exec("DELETE FROM produtos");

const inserirProduto = db.prepare(`
    INSERT INTO produtos (nome, descricao, preco, imagem)
    VALUES (?, ?, ?, ?)
`);

for (const produto of cardapio) {
    inserirProduto.run(
        produto.nome,
        produto.descricao,
        produto.preco,
        produto.imagem
    );
}

// Consultar cardápio
app.get("/api/produtos", (req, res) => {
    const produtos = db.prepare(
        "SELECT * FROM produtos ORDER BY id"
    ).all();

    res.json(produtos);
});

// Registrar pedido
app.post("/api/pedidos", (req, res) => {
    try {
        const { itens } = req.body;

        if (!Array.isArray(itens) || itens.length === 0) {
            return res.status(400).json({
                erro: "Adicione produtos ao pedido."
            });
        }

        let totalCalculado = 0;
        const itensValidados = [];

        for (const item of itens) {
            const produtoId = Number(item.produtoId);
            const quantidade = Number(item.quantidade);

            if (
                !Number.isInteger(produtoId) ||
                !Number.isInteger(quantidade) ||
                quantidade < 1
            ) {
                return res.status(400).json({
                    erro: "Produto ou quantidade inválida."
                });
            }

            const produto = db.prepare(
                "SELECT id, nome, preco FROM produtos WHERE id = ?"
            ).get(produtoId);

            if (!produto) {
                return res.status(400).json({
                    erro: "Um dos produtos não foi encontrado."
                });
            }

            totalCalculado += produto.preco * quantidade;

            itensValidados.push({
                produtoId: produto.id,
                nome: produto.nome,
                quantidade,
                preco: produto.preco
            });
        }

        const resultado = db.prepare(`
            INSERT INTO pedidos (itens, total)
            VALUES (?, ?)
        `).run(
            JSON.stringify(itensValidados),
            totalCalculado
        );

        res.status(201).json({
            mensagem: "Pedido registrado com sucesso!",
            id: Number(resultado.lastInsertRowid),
            itens: itensValidados,
            total: totalCalculado
        });

    } catch (erro) {
        console.error("Erro ao registrar pedido:", erro);

        res.status(500).json({
            erro: "Não foi possível registrar o pedido."
        });
    }
});

// Consultar pedidos registrados
app.get("/api/pedidos", (req, res) => {
    const pedidos = db.prepare(
        "SELECT * FROM pedidos ORDER BY id DESC"
    ).all();

    res.json(pedidos);
});

app.listen(PORTA, () => {
    console.log(
        `Forno Nobre rodando em http://localhost:${PORTA}`
    );
});