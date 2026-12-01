
// ==========================================
// FORNO NOBRE - SISTEMA DA PIZZARIA
// ==========================================

const WHATSAPP = "5583982056565";

let produtos = [];
let carrinho = [];

// Formatar valores em reais
function formatarPreco(valor) {
    return Number(valor).toLocaleString("pt-BR", {
        style: "currency",
        currency: "BRL"
    });
}

// ==========================================
// CARREGAR CARDÁPIO DO SQLITE
// ==========================================

async function carregarProdutos() {
    const lista = document.getElementById("lista-produtos");

    lista.innerHTML = `
        <p class="text-center">Carregando cardápio...</p>
    `;

    try {
        const resposta = await fetch("/api/produtos");

        if (!resposta.ok) {
            throw new Error("Erro ao consultar os produtos.");
        }

        produtos = await resposta.json();

        lista.innerHTML = "";

        if (produtos.length === 0) {
            lista.innerHTML = `
                <p class="text-center">Nenhuma pizza cadastrada.</p>
            `;
            return;
        }

        produtos.forEach(produto => {
            lista.innerHTML += `
                <div class="col-md-6 col-lg-4">
                    <div class="card produto-card h-100">

                        <img
                            src="${produto.imagem}"
                            class="card-img-top"
                            alt="${produto.nome}"
                        >

                        <div class="card-body d-flex flex-column">

                            <h5 class="card-title">
                                ${produto.nome}
                            </h5>

                            <p class="card-text">
                                ${produto.descricao}
                            </p>

                            <div class="mt-auto d-flex justify-content-between align-items-center">

                                <strong class="preco">
                                    ${formatarPreco(produto.preco)}
                                </strong>

                                <button
                                    class="btn btn-danger"
                                    onclick="adicionarCarrinho(${produto.id})"
                                >
                                    Adicionar
                                </button>

                            </div>

                        </div>
                    </div>
                </div>
            `;
        });

    } catch (erro) {
        console.error(erro);

        lista.innerHTML = `
            <div class="col-12">
                <div class="alert alert-danger">
                    Não foi possível carregar o cardápio.
                    Verifique se o servidor está funcionando.
                </div>
            </div>
        `;
    }
}

// ==========================================
// ADICIONAR AO CARRINHO
// ==========================================

function adicionarCarrinho(id) {
    const produto = produtos.find(item => item.id === id);

    if (!produto) {
        alert("Produto não encontrado.");
        return;
    }

    const item = carrinho.find(item => item.id === id);

    if (item) {
        item.quantidade++;
    } else {
        carrinho.push({
            id: produto.id,
            nome: produto.nome,
            preco: Number(produto.preco),
            imagem: produto.imagem,
            quantidade: 1
        });
    }

    atualizarCarrinho();
    mostrarMensagem("Pizza adicionada ao carrinho!");
}

// ==========================================
// ALTERAR QUANTIDADE
// ==========================================

function alterarQuantidade(id, quantidade) {
    const item = carrinho.find(item => item.id === id);

    if (!item) return;

    item.quantidade += quantidade;

    if (item.quantidade <= 0) {
        carrinho = carrinho.filter(item => item.id !== id);
    }

    atualizarCarrinho();
}

// ==========================================
// REMOVER ITEM
// ==========================================

function removerDoCarrinho(id) {
    carrinho = carrinho.filter(item => item.id !== id);
    atualizarCarrinho();
}

// ==========================================
// ATUALIZAR CARRINHO
// ==========================================

function atualizarCarrinho() {
    const area = document.getElementById("itens-carrinho");
    const contador = document.getElementById("contador");
    const totalElemento = document.getElementById("total");

    const quantidadeTotal = carrinho.reduce(
        (soma, item) => soma + item.quantidade,
        0
    );

    const valorTotal = carrinho.reduce(
        (soma, item) => soma + item.preco * item.quantidade,
        0
    );

    contador.textContent = quantidadeTotal;
    totalElemento.textContent = formatarPreco(valorTotal);

    if (carrinho.length === 0) {
        area.innerHTML = `
            <p>Seu carrinho está vazio.</p>
        `;
        return;
    }

    area.innerHTML = "";

    carrinho.forEach(item => {
        area.innerHTML += `
            <div class="item-carrinho d-flex justify-content-between align-items-center gap-3 mb-3">

                <div>
                    <strong>${item.nome}</strong>
                    <p class="mb-0">
                        ${formatarPreco(item.preco)} cada
                    </p>
                </div>

                <div class="d-flex align-items-center gap-2">

                    <button
                        class="btn btn-sm btn-outline-danger"
                        onclick="alterarQuantidade(${item.id}, -1)"
                    >
                        −
                    </button>

                    <strong>${item.quantidade}</strong>

                    <button
                        class="btn btn-sm btn-outline-danger"
                        onclick="alterarQuantidade(${item.id}, 1)"
                    >
                        +
                    </button>

                </div>

                <strong>
                    ${formatarPreco(item.preco * item.quantidade)}
                </strong>

                <button
                    class="btn btn-sm btn-outline-secondary"
                    onclick="removerDoCarrinho(${item.id})"
                    title="Remover"
                >
                    X
                </button>

            </div>
        `;
    });
}

// ==========================================
// LIMPAR CARRINHO
// ==========================================

function limparCarrinho() {
    carrinho = [];

    atualizarCarrinho();

    document.getElementById("resultado-pedido").innerHTML = "";
}

// ==========================================
// MOSTRAR CARRINHO
// ==========================================

function mostrarCarrinho() {
    document.getElementById("area-carrinho").scrollIntoView({
        behavior: "smooth"
    });
}

// ==========================================
// MENSAGEM DE CONFIRMAÇÃO
// ==========================================

function mostrarMensagem(texto) {
    const mensagem = document.getElementById("mensagem");

    mensagem.textContent = texto;
    mensagem.classList.remove("d-none");

    setTimeout(() => {
        mensagem.classList.add("d-none");
    }, 2500);
}

// ==========================================
// MONTAR MENSAGEM DO WHATSAPP
// ==========================================

function criarMensagemWhatsApp(pedido) {
    let mensagem = "🍕 FORNO NOBRE - NOVO PEDIDO 🍕\n\n";

    mensagem += `Pedido número: ${pedido.id}\n\n`;
    mensagem += "PRODUTOS:\n";

    pedido.itens.forEach(item => {
        mensagem += `\n${item.nome}\n`;
        mensagem += `Quantidade: ${item.quantidade}\n`;
        mensagem += `Valor unitário: ${formatarPreco(item.preco)}\n`;
        mensagem += `Subtotal: ${formatarPreco(item.preco * item.quantidade)}\n`;
    });

    mensagem += "\n--------------------------\n";
    mensagem += `TOTAL: ${formatarPreco(pedido.total)}\n`;
    mensagem += "--------------------------\n\n";
    mensagem += "Olá! Gostaria de confirmar este pedido.";

    return mensagem;
}

// ==========================================
// FINALIZAR PEDIDO E ENVIAR AO WHATSAPP
// ==========================================

async function finalizarPedido() {
    if (carrinho.length === 0) {
        alert("Adicione pelo menos uma pizza ao carrinho.");
        return;
    }

    // Abrir a janela durante o clique do usuário
    const janelaWhatsApp = window.open("about:blank", "_blank");

    const dadosPedido = {
        itens: carrinho.map(item => ({
            produtoId: item.id,
            quantidade: item.quantidade
        }))
    };

    try {
        const resposta = await fetch("/api/pedidos", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(dadosPedido)
        });

        const resultado = await resposta.json();

        if (!resposta.ok) {
            throw new Error(
                resultado.erro || "Não foi possível registrar o pedido."
            );
        }

        const mensagem = criarMensagemWhatsApp(resultado);

        const linkWhatsApp =
            `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(mensagem)}`;

        document.getElementById("resultado-pedido").innerHTML = `
            <div class="alert alert-success">

                <h5>Pedido registrado com sucesso!</h5>

                <p>Pedido número: ${resultado.id}</p>

                <p>
                    Total:
                    <strong>${formatarPreco(resultado.total)}</strong>
                </p>

                <a
                    href="${linkWhatsApp}"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="btn btn-success"
                >
                    Enviar pedido pelo WhatsApp
                </a>

            </div>
        `;

        if (janelaWhatsApp && !janelaWhatsApp.closed) {
            janelaWhatsApp.location.href = linkWhatsApp;
        }

        carrinho = [];
        atualizarCarrinho();

    } catch (erro) {
        if (janelaWhatsApp && !janelaWhatsApp.closed) {
            janelaWhatsApp.close();
        }

        console.error(erro);

        alert("Erro ao finalizar pedido: " + erro.message);
    }
}

// ==========================================
// INICIAR A APLICAÇÃO
// ==========================================

atualizarCarrinho();
carregarProdutos();

