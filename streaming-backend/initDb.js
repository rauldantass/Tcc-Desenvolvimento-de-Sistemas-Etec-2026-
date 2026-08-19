// TABELA DO BANCO DE DADOS: "streaming_educacional"
const mysql = require('mysql2/promise');
require('dotenv').config();

const dbConfig = { 
    host: process.env.DB_HOST || 'localhost', 
    user: process.env.DB_USER || 'root', 
    password: process.env.DB_PASSWORD || '' 
};

const DB_NAME = process.env.DB_NAME || 'streaming_educacional';

async function inicializarBanco() {
    let conexao;
    try {
        conexao = await mysql.createConnection(dbConfig);
        console.log('🔄 Conectado ao MySQL local...');

        await conexao.query(`DROP DATABASE IF EXISTS \`${DB_NAME}\`;`);
        await conexao.query(`CREATE DATABASE \`${DB_NAME}\`;`);
        await conexao.query(`USE \`${DB_NAME}\`;`);

        // 1. TABELA ESCOLAS
        await conexao.query(`
          CREATE TABLE escolas (
            id INT AUTO_INCREMENT PRIMARY KEY,
            nome VARCHAR(255) NOT NULL,
            email VARCHAR(255) UNIQUE NOT NULL,
            senha VARCHAR(255) NOT NULL,
            criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP
          );
        `);

        // 2. TABELA DOS USUARIOS
        await conexao.query(`
          CREATE TABLE usuarios (
            id INT AUTO_INCREMENT PRIMARY KEY,
            nome VARCHAR(255) NOT NULL,
            email VARCHAR(255) UNIQUE NOT NULL,
            senha VARCHAR(255) NOT NULL,
            papel ENUM('professor', 'aluno') NOT NULL,
            id_escola INT,
            nickname VARCHAR(100) NULL,
            foto_url VARCHAR(500) NULL,
            banner_url VARCHAR(500) NULL,
            notificacoes BOOLEAN DEFAULT true,
            turma VARCHAR(255) NULL,
            sala VARCHAR(255) NULL,
            criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (id_escola) REFERENCES escolas(id) ON DELETE CASCADE
          );
        `);

        // 3. TABELA DE CURSOS
        await conexao.query(`
          CREATE TABLE cursos (
            id INT AUTO_INCREMENT PRIMARY KEY,
            nome VARCHAR(255) NOT NULL,
            id_escola INT NOT NULL,
            criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (id_escola) REFERENCES escolas(id) ON DELETE CASCADE
          );
        `);

        // 4. TABELA PIVÔ: USUARIO_CURSOS (Relacionamento N:N)
        await conexao.query(`
          CREATE TABLE usuario_cursos (
            id_usuario INT NOT NULL,
            id_curso INT NOT NULL,
            PRIMARY KEY (id_usuario, id_curso),
            FOREIGN KEY (id_usuario) REFERENCES usuarios(id) ON DELETE CASCADE,
            FOREIGN KEY (id_curso) REFERENCES cursos(id) ON DELETE CASCADE
          );
        `);

        // 5. TABELA DE VÍDEOS
        await conexao.query(`
          CREATE TABLE videos (
            id INT AUTO_INCREMENT PRIMARY KEY,
            titulo VARCHAR(255) NOT NULL,
            descricao TEXT,
            url_video VARCHAR(500) NOT NULL,
            thumbnail VARCHAR(500) NULL,
            autor VARCHAR(255) NOT NULL,
            id_escola INT NOT NULL,
            id_professor INT NOT NULL,
            curso_destino VARCHAR(255) DEFAULT 'Todos',
            visibilidade ENUM('publico', 'escola', 'curso') DEFAULT 'escola',
            criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (id_escola) REFERENCES escolas(id) ON DELETE CASCADE,
            FOREIGN KEY (id_professor) REFERENCES usuarios(id) ON DELETE CASCADE
          );
        `);

        // 5.1 TABELA DE ANEXOS DO VÍDEO (MÚLTIPLOS PDFS POR VÍDEO)
        await conexao.query(`
          CREATE TABLE video_anexos (
            id INT AUTO_INCREMENT PRIMARY KEY,
            id_video INT NOT NULL,
            url VARCHAR(500) NOT NULL,
            titulo_original VARCHAR(255) NULL,
            criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (id_video) REFERENCES videos(id) ON DELETE CASCADE
          );
        `);

        // 6. TABELA DE COMENTÁRIOS
        await conexao.query(`
          CREATE TABLE comentarios (
            id INT AUTO_INCREMENT PRIMARY KEY,
            id_video INT NOT NULL,
            id_usuario INT NOT NULL,
            texto TEXT NOT NULL,
            id_resposta INT NULL, 
            criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (id_video) REFERENCES videos(id) ON DELETE CASCADE,
            FOREIGN KEY (id_usuario) REFERENCES usuarios(id) ON DELETE CASCADE,
            FOREIGN KEY (id_resposta) REFERENCES comentarios(id) ON DELETE CASCADE
          );
        `);

        // 7. TABELA DE HISTÓRICO
        await conexao.query(`
          CREATE TABLE historico (
            id_usuario INT NOT NULL,
            id_video INT NOT NULL,
            tempo_parado INT DEFAULT 0,
            atualizado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY (id_usuario, id_video),
            FOREIGN KEY (id_usuario) REFERENCES usuarios(id) ON DELETE CASCADE,
            FOREIGN KEY (id_video) REFERENCES videos(id) ON DELETE CASCADE
          );
        `);

        // 8. TABELA DE ADMINS
        await conexao.query(`
          CREATE TABLE admins (
            id INT AUTO_INCREMENT PRIMARY KEY,
            nome VARCHAR(255) NOT NULL,
            email VARCHAR(255) UNIQUE NOT NULL,
            senha VARCHAR(255) NOT NULL,
            criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP
          );
        `);
        
        console.log(`✅ Banco de dados "${DB_NAME}" recriado com sucesso!`);
    } catch (error) {
        console.error('❌ Erro ao recriar o banco:', error.message);
    } finally {
        if (conexao) await conexao.end();
        process.exit(0);
    }
}

inicializarBanco();