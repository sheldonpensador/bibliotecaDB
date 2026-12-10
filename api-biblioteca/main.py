
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field, field_validator
from urllib.parse import urlparse
import sqlite3

app = FastAPI(title="API Biblioteca IFMA")

# Configuração CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:8081",
        "http://127.0.0.1:8081"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Banco de dados SQLite
DB_NAME = "biblioteca.db"


def conectar():
    conn = sqlite3.connect(DB_NAME)
    conn.row_factory = sqlite3.Row
    return conn


# Modelo com validações
class Livro(BaseModel):
    titulo: str = Field(min_length=1)
    autor: str = Field(min_length=1)
    imagem: str
    nota: float = Field(ge=0, le=5)
    disponivel: bool = True

    @field_validator("titulo", "autor")
    @classmethod
    def validar_texto(cls, valor):
        valor = valor.strip()
        if not valor:
            raise ValueError("O campo não pode ficar vazio")
        return valor

    @field_validator("imagem")
    @classmethod
    def validar_imagem(cls, valor):
        valor = valor.strip()
        url = urlparse(valor)

        if url.scheme not in ("http", "https") or not url.netloc:
            raise ValueError("Informe uma URL válida para a imagem")

        return valor


# Criar tabela e cadastrar livros iniciais
@app.on_event("startup")
def iniciar_banco():
    with conectar() as conn:
        conn.execute("""
            CREATE TABLE IF NOT EXISTS livros (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                titulo TEXT NOT NULL,
                autor TEXT NOT NULL,
                imagem TEXT NOT NULL,
                nota REAL NOT NULL,
                disponivel INTEGER NOT NULL DEFAULT 1
            )
        """)

        quantidade = conn.execute(
            "SELECT COUNT(*) FROM livros"
        ).fetchone()[0]

        if quantidade == 0:
            livros_iniciais = [
                (
                    "Algoritimos Funcionais",
                    "Edécio Fernando Iepsen",
                    "https://m.media-amazon.com/images/P/B08M48DR48.01._SCLZZZZZZZ_SX500_.jpg",
                    4.8, 1
                ),
                (
                    "Entendendo algoritimos",
                    "Erich Gamma",
                    "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRMPoKz9slzVS2mN-olTFnZTEvcXIS4F6zHnu2RPdyvWA&s=10",
                    4.6, 1
                ),
                (
                    "Linguagem C",
                    "Ian Sommerville",
                    "https://s3.novatec.com.br/capas-ampliadas/capa-ampliada-9788575224854.jpg",
                    4.7, 1
                )
            ]

            conn.executemany("""
                INSERT INTO livros
                (titulo, autor, imagem, nota, disponivel)
                VALUES (?, ?, ?, ?, ?)
            """, livros_iniciais)


def converter_livro(livro):
    dados = dict(livro)
    dados["disponivel"] = bool(dados["disponivel"])
    return dados


@app.get("/")
def home():
    return {"mensagem": "API Biblioteca IFMA funcionando!"}


# Listar todos os livros
@app.get("/livros")
def listar_livros():
    with conectar() as conn:
        livros = conn.execute(
            "SELECT * FROM livros"
        ).fetchall()

    return [converter_livro(livro) for livro in livros]


# Consultar um livro
@app.get("/livros/{livro_id}")
def consultar_livro(livro_id: int):
    with conectar() as conn:
        livro = conn.execute(
            "SELECT * FROM livros WHERE id = ?",
            (livro_id,)
        ).fetchone()

    if livro is None:
        raise HTTPException(
            status_code=404,
            detail="Livro não encontrado"
        )

    return converter_livro(livro)


# Cadastrar livro
@app.post("/livros", status_code=201)
def cadastrar_livro(livro: Livro):
    dados = livro.model_dump()

    with conectar() as conn:
        cursor = conn.execute("""
            INSERT INTO livros
            (titulo, autor, imagem, nota, disponivel)
            VALUES (?, ?, ?, ?, ?)
        """, (
            dados["titulo"],
            dados["autor"],
            dados["imagem"],
            dados["nota"],
            int(dados["disponivel"])
        ))

        novo_id = cursor.lastrowid

        novo_livro = conn.execute(
            "SELECT * FROM livros WHERE id = ?",
            (novo_id,)
        ).fetchone()

    return converter_livro(novo_livro)


# Atualizar livro
@app.put("/livros/{livro_id}")
def atualizar_livro(livro_id: int, dados: Livro):
    livro = dados.model_dump()

    with conectar() as conn:
        existente = conn.execute(
            "SELECT id FROM livros WHERE id = ?",
            (livro_id,)
        ).fetchone()

        if existente is None:
            raise HTTPException(
                status_code=404,
                detail="Livro não encontrado"
            )

        conn.execute("""
            UPDATE livros
            SET titulo = ?, autor = ?, imagem = ?,
                nota = ?, disponivel = ?
            WHERE id = ?
        """, (
            livro["titulo"],
            livro["autor"],
            livro["imagem"],
            livro["nota"],
            int(livro["disponivel"]),
            livro_id
        ))

        atualizado = conn.execute(
            "SELECT * FROM livros WHERE id = ?",
            (livro_id,)
        ).fetchone()

    return converter_livro(atualizado)


# Excluir livro
@app.delete("/livros/{livro_id}")
def excluir_livro(livro_id: int):
    with conectar() as conn:
        livro = conn.execute(
            "SELECT * FROM livros WHERE id = ?",
            (livro_id,)
        ).fetchone()

        if livro is None:
            raise HTTPException(
                status_code=404,
                detail="Livro não encontrado"
            )

        conn.execute(
            "DELETE FROM livros WHERE id = ?",
            (livro_id,)
        )

    return converter_livro(livro)
