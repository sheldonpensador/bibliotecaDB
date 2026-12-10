git add .git add .import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

// AJUSTE AQUI conforme onde você roda o app:
// Emulador Android:        http://10.0.2.2:8000
// Celular físico/Expo Go:  http://SEU_IP_NA_REDE:8000  (ex.: http://192.168.0.10:8000)
// Navegador (web):         http://127.0.0.1:8000
const API_URL = "http://127.0.0.1:8000";
const CAPA_PADRAO = "https://cdn-icons-png.flaticon.com/512/2232/2232688.png";
const GREEN = "#e60707";
const DARK_GREEN = "#e61515";

type Livro = {
  id: number;
  titulo: string;
  autor: string;
  imagem: string;
  nota: number;
  disponivel: boolean;
};

export default function App() {
  const scrollRef = useRef<ScrollView>(null);

  const [livros, setLivros] = useState<Livro[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);

  const [mostrarFormulario, setMostrarFormulario] = useState(false);
  const [editandoId, setEditandoId] = useState<number | null>(null);
  const [titulo, setTitulo] = useState("");
  const [autor, setAutor] = useState("");
  const [imagem, setImagem] = useState("");
  const [nota, setNota] = useState("5.0");
  const [disponivel, setDisponivel] = useState(true);

  const [livroSelecionado, setLivroSelecionado] = useState<Livro | null>(null);

  useEffect(() => {
    carregarLivros();
  }, []);

  // GET /livros
  async function carregarLivros() {
    setCarregando(true);
    setErro(null);
    try {
      const resp = await fetch(`${API_URL}/livros`);
      if (!resp.ok) throw new Error("Resposta inválida do servidor");
      const dados: Livro[] = await resp.json();
      setLivros(dados);
    } catch (e) {
      console.log("Erro:", e);
      setErro("Não foi possível conectar à API. Verifique a conexão.");
    } finally {
      setCarregando(false);
    }
  }

  // GET /livros/{id}
  async function consultarLivro(id: number) {
    try {
      const resp = await fetch(`${API_URL}/livros/${id}`);
      if (!resp.ok) throw new Error("Livro não encontrado");
      const dados: Livro = await resp.json();
      setLivroSelecionado(dados);
    } catch (e) {
      console.log("Erro:", e);
      Alert.alert("Erro", "Não foi possível carregar o livro.");
    }
  }

  function limparFormulario() {
    setTitulo("");
    setAutor("");
    setImagem("");
    setNota("5.0");
    setDisponivel(true);
    setEditandoId(null);
    setMostrarFormulario(false);
  }

  function iniciarEdicao(livro: Livro) {
    setTitulo(livro.titulo);
    setAutor(livro.autor);
    setImagem(livro.imagem);
    setNota(String(livro.nota));
    setDisponivel(livro.disponivel);
    setEditandoId(livro.id);
    setMostrarFormulario(true);
    setLivroSelecionado(null);
    scrollRef.current?.scrollTo({ y: 0, animated: true });
  }

  // POST /livros  ou  PUT /livros/{id}
  async function salvarLivro() {
    if (!titulo.trim() || !autor.trim()) {
      Alert.alert("Atenção", "Preencha título e autor!");
      return;
    }

    const notaNum = Number(nota.replace(",", "."));
    if (isNaN(notaNum) || notaNum < 0 || notaNum > 5) {
      Alert.alert("Atenção", "A nota deve estar entre 0 e 5.");
      return;
    }

    const editando = editandoId !== null;

    try {
      const resp = await fetch(
        editando ? `${API_URL}/livros/${editandoId}` : `${API_URL}/livros`,
        {
          method: editando ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            titulo,
            autor,
            imagem: imagem.trim() || CAPA_PADRAO,
            nota: notaNum,
            disponivel,
          }),
        },
      );

      if (!resp.ok) throw new Error("Erro ao salvar livro");

      Alert.alert(
        "Sucesso",
        editando ? "Livro atualizado!" : "Livro cadastrado!",
      );
      limparFormulario();
      carregarLivros();
    } catch (e) {
      console.log("Erro:", e);
      Alert.alert("Erro", "Não foi possível salvar o livro.");
    }
  }

  async function confirmarExclusao(livro: Livro) {
    try {
      const resp = await fetch(`${API_URL}/livros/${livro.id}`, {
        method: "DELETE",
      });

      if (!resp.ok) {
        throw new Error("Erro ao excluir livro");
      }

      setLivroSelecionado(null);

      await carregarLivros();
    } catch (erro) {
      console.log("Erro ao excluir:", erro);
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.screen}>
        <ScrollView
          ref={scrollRef}
          style={styles.content}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.header}>
            <View>
              <Text style={styles.logo}>IFMA</Text>
              <Text style={styles.title}>Biblioteca IFMA</Text>
              <Text style={styles.subtitle}>Seu conhecimento começa aqui</Text>
            </View>

            <View style={styles.notification}>
              <Text style={styles.notificationIcon}>🔔</Text>
            </View>
          </View>

          <View style={styles.searchBox}>
            <Text style={styles.searchIcon}>🔍</Text>
            <Text style={styles.searchText}>
              Pesquisar livros, autores, temas...
            </Text>
          </View>

          <View style={styles.banner}>
            <View style={styles.bannerTextArea}>
              <Text style={styles.bannerTitle}>Explore nossa biblioteca</Text>
              <Text style={styles.bannerSubtitle}>
                {livros.length} títulos disponíveis para você!
              </Text>

              <TouchableOpacity style={styles.bannerButton}>
                <Text style={styles.bannerButtonText}>Ver acervo</Text>
              </TouchableOpacity>
            </View>

            <Image
              source={{
                uri: "https://cdn-icons-png.flaticon.com/512/2232/2232688.png",
              }}
              style={styles.bannerImage}
            />
          </View>

          <TouchableOpacity
            style={[styles.bannerButton, styles.addButton]}
            onPress={() => {
              if (mostrarFormulario) limparFormulario();
              else setMostrarFormulario(true);
            }}
          >
            <Text style={styles.bannerButtonText}>
              {mostrarFormulario ? "Fechar" : "+ Cadastrar livro"}
            </Text>
          </TouchableOpacity>

          {mostrarFormulario && (
            <View style={styles.form}>
              <Text style={styles.formTitle}>
                {editandoId !== null ? "Editar livro" : "Novo livro"}
              </Text>

              <TextInput
                style={styles.input}
                placeholder="Título"
                value={titulo}
                onChangeText={setTitulo}
              />
              <TextInput
                style={styles.input}
                placeholder="Autor"
                value={autor}
                onChangeText={setAutor}
              />
              <TextInput
                style={styles.input}
                placeholder="URL da imagem (https://...)"
                value={imagem}
                onChangeText={setImagem}
                autoCapitalize="none"
                autoCorrect={false}
              />
              <TextInput
                style={styles.input}
                placeholder="Nota (0 a 5)"
                value={nota}
                onChangeText={setNota}
                keyboardType="decimal-pad"
              />

              <TouchableOpacity
                style={styles.btn}
                onPress={() => setDisponivel(!disponivel)}
              >
                <Text>{disponivel ? "✅ Disponível" : "⛔ Indisponível"}</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.bannerButton, styles.saveButton]}
                onPress={salvarLivro}
              >
                <Text style={styles.bannerButtonText}>
                  {editandoId !== null ? "Salvar alterações" : "Cadastrar"}
                </Text>
              </TouchableOpacity>
            </View>
          )}

          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Livros em destaque</Text>
            <Text style={styles.seeAll}>Ver todos</Text>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.categoryScroll}
          >
            <Text style={[styles.category, styles.categoryActive]}>Todos</Text>
            <Text style={styles.category}>Tecnologia</Text>
            <Text style={styles.category}>Educação</Text>
            <Text style={styles.category}>Ciências</Text>
            <Text style={styles.category}>Gestão</Text>
            <Text style={styles.category}>Inovação</Text>
          </ScrollView>

          {carregando && <ActivityIndicator size="large" color="#555555" />}

          {erro && (
            <View style={styles.erroBox}>
              <Text style={styles.erroTexto}>{erro}</Text>
              <TouchableOpacity style={styles.btn} onPress={carregarLivros}>
                <Text>Tentar novamente</Text>
              </TouchableOpacity>
            </View>
          )}

          {!carregando && !erro && livros.length === 0 && (
            <Text style={styles.vazio}>
              Nenhum livro cadastrado ainda. Toque em "+ Cadastrar livro".
            </Text>
          )}

          {livros.map((livro) => (
            <TouchableOpacity
              key={livro.id}
              onPress={() => consultarLivro(livro.id)}
            >
              <BookCard
                image={livro.imagem}
                title={livro.titulo}
                author={livro.autor}
                rating={String(livro.nota)}
                disponivel={livro.disponivel}
              />
            </TouchableOpacity>
          ))}
        </ScrollView>

        <View style={styles.bottomNav}>
          <NavItem icon="🏠" label="Início" active />
          <NavItem icon="📖" label="Meus Livros" />
          <NavItem icon="✍️" label="Empréstimos" />
          <NavItem icon="👤" label="Perfil" />
        </View>
      </View>

      {/* Modal de detalhes (GET /livros/{id}) */}
      <Modal
        visible={livroSelecionado !== null}
        animationType="slide"
        transparent
        onRequestClose={() => setLivroSelecionado(null)}
      >
        <View style={styles.modalFundo}>
          <View style={styles.modalCaixa}>
            {livroSelecionado && (
              <>
                <Image
                  source={{ uri: livroSelecionado.imagem }}
                  style={styles.modalImagem}
                  resizeMode="contain"
                />
                <Text style={styles.bookTitle}>{livroSelecionado.titulo}</Text>
                <Text style={styles.bookAuthor}>{livroSelecionado.autor}</Text>
                <Text style={styles.modalInfo}>
                  Nota: {livroSelecionado.nota}
                </Text>
                <Text style={styles.modalInfo}>
                  {livroSelecionado.disponivel ? "Disponível" : "Indisponível"}
                </Text>

                <TouchableOpacity
                  style={styles.btn}
                  onPress={() => iniciarEdicao(livroSelecionado)}
                >
                  <Text>Editar</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.btn}
                  onPress={() => confirmarExclusao(livroSelecionado)}
                >
                  <Text style={{ color: "red" }}>Excluir</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.btn}
                  onPress={() => setLivroSelecionado(null)}
                >
                  <Text>Fechar</Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

function BookCard({
  image,
  title,
  author,
  rating,
  disponivel,
}: {
  image: string;
  title: string;
  author: string;
  rating: string;
  disponivel: boolean;
}) {
  return (
    <View style={styles.bookCard}>
      <Image source={{ uri: image }} style={styles.bookImage} />

      <View style={styles.bookInfo}>
        <Text style={styles.bookTitle}>{title}</Text>
        <Text style={styles.bookAuthor}>{author}</Text>

        <View style={styles.bookDetails}>
          <Text style={styles.star}>⭐</Text>
          <Text style={styles.rating}>{rating}</Text>
          <Text style={styles.dot}>●</Text>
          <Text style={styles.available}>
            {disponivel ? "Disponível" : "Indisponível"}
          </Text>
        </View>
      </View>

      <Text style={styles.arrow}>›</Text>
    </View>
  );
}

function NavItem({
  icon,
  label,
  active,
}: {
  icon: string;
  label: string;
  active?: boolean;
}) {
  return (
    <TouchableOpacity style={styles.navItem}>
      <Text style={[styles.navIcon, active && styles.navIconActive]}>
        {icon}
      </Text>
      <Text style={[styles.navLabel, active && styles.navLabelActive]}>
        {label}
      </Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },

  screen: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },

  content: {
    flex: 1,
  },

  scrollContent: {
    paddingHorizontal: 22,
    paddingTop: 20,
    paddingBottom: 110,
  },

  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 24,
  },

  logo: {
    fontSize: 22,
    fontWeight: "900",
    color: DARK_GREEN,
    marginBottom: 8,
  },

  title: {
    fontSize: 30,
    fontWeight: "900",
    color: GREEN,
  },

  subtitle: {
    fontSize: 15,
    color: "#666666",
    marginTop: 3,
  },

  notification: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: GREEN,
    justifyContent: "center",
    alignItems: "center",
  },

  notificationIcon: {
    fontSize: 22,
  },

  searchBox: {
    height: 58,
    borderWidth: 1.5,
    borderColor: GREEN,
    borderRadius: 30,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 18,
    marginBottom: 26,
  },

  searchIcon: {
    fontSize: 22,
    marginRight: 10,
  },

  searchText: {
    fontSize: 16,
    color: "#888888",
  },

  banner: {
    backgroundColor: GREEN,
    borderRadius: 18,
    padding: 20,
    minHeight: 180,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 28,
  },

  bannerTextArea: {
    flex: 1,
  },

  bannerTitle: {
    color: "#FFFFFF",
    fontSize: 25,
    fontWeight: "900",
    width: 190,
  },

  bannerSubtitle: {
    color: "#FFFFFF",
    fontSize: 16,
    marginTop: 12,
    width: 190,
    lineHeight: 23,
  },

  bannerButton: {
    backgroundColor: "#FFFFFF",
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderRadius: 10,
    alignSelf: "flex-start",
    marginTop: 18,
  },

  bannerButtonText: {
    color: GREEN,
    fontSize: 15,
    fontWeight: "800",
  },

  bannerImage: {
    width: 125,
    height: 125,
    resizeMode: "contain",
  },

  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },

  sectionTitle: {
    fontSize: 24,
    fontWeight: "900",
    color: "#111111",
  },

  seeAll: {
    color: GREEN,
    fontSize: 16,
    fontWeight: "800",
  },

  categoryScroll: {
    marginBottom: 18,
  },

  category: {
    backgroundColor: "#EFEFEF",
    color: "#555555",
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderRadius: 22,
    fontSize: 15,
    fontWeight: "600",
    marginRight: 10,
  },

  categoryActive: {
    backgroundColor: GREEN,
    color: "#FFFFFF",
  },

  bookCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E1E1E1",
    borderRadius: 18,
    padding: 14,
    marginBottom: 16,
    minHeight: 118,
  },

  bookImage: {
    width: 82,
    height: 82,
    borderRadius: 12,
    marginRight: 16,
    resizeMode: "contain",
  },

  bookInfo: {
    flex: 1,
  },

  bookTitle: {
    fontSize: 18,
    fontWeight: "900",
    color: "#111111",
  },

  bookAuthor: {
    fontSize: 14,
    color: "#666666",
    marginTop: 5,
  },

  bookDetails: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 8,
  },

  star: {
    fontSize: 18,
    marginRight: 4,
  },

  rating: {
    fontSize: 15,
    color: GREEN,
    fontWeight: "900",
    marginRight: 16,
  },

  dot: {
    color: GREEN,
    fontSize: 18,
    marginRight: 6,
  },

  available: {
    fontSize: 15,
    color: "#555555",
  },

  arrow: {
    fontSize: 40,
    color: GREEN,
    fontWeight: "300",
    marginLeft: 8,
  },

  bottomNav: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    height: 82,
    backgroundColor: "#FFFFFF",
    borderTopWidth: 1,
    borderTopColor: "#E2E2E2",
    flexDirection: "row",
    justifyContent: "space-around",
    alignItems: "center",
    paddingBottom: 8,
  },

  navItem: {
    alignItems: "center",
    justifyContent: "center",
    width: 80,
  },

  navIcon: {
    fontSize: 28,
    color: "#666666",
  },

  navIconActive: {
    color: GREEN,
  },

  navLabel: {
    fontSize: 12,
    color: "#555555",
    marginTop: 4,
  },

  navLabelActive: {
    color: GREEN,
    fontWeight: "900",
  },

  // ---------- Estilos novos ----------

  // Botão "+ Cadastrar livro" fora do banner: borda para aparecer no fundo branco
  addButton: {
    borderWidth: 1.5,
    borderColor: GREEN,
    marginTop: 0,
    marginBottom: 20,
  },

  form: {
    marginBottom: 24,
  },

  formTitle: {
    fontSize: 20,
    fontWeight: "900",
    color: "#111111",
    marginBottom: 12,
  },

  saveButton: {
    borderWidth: 1.5,
    borderColor: GREEN,
  },

  input: {
    borderWidth: 1,
    borderColor: "#CCCCCC",
    borderRadius: 10,
    padding: 12,
    marginBottom: 10,
    fontSize: 16,
  },

  btn: {
    padding: 12,
    alignItems: "center",
    marginTop: 8,
    borderWidth: 1,
    borderColor: "#DDDDDD",
    borderRadius: 10,
  },

  erroBox: {
    marginBottom: 16,
  },

  erroTexto: {
    color: "red",
    fontSize: 15,
    marginBottom: 4,
  },

  vazio: {
    color: "#666666",
    fontSize: 15,
    textAlign: "center",
    marginTop: 10,
  },

  modalFundo: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    padding: 24,
  },

  modalCaixa: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 20,
  },

  modalImagem: {
    width: 120,
    height: 160,
    alignSelf: "center",
    marginBottom: 12,
  },

  modalInfo: {
    fontSize: 15,
    color: "#333333",
    marginTop: 6,
  },
});
