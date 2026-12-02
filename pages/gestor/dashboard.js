document.addEventListener('DOMContentLoaded', () => {
    if (!protegerRotaGestor()) return;

    renderizarMenuGestor('dashboard');
    carregarPainel();
});

async function carregarPainel() {
    const corpoTabela = document.getElementById('linhas-ultimos-registros');
    const mensagemVazia = document.getElementById('mensagem-vazia-registros');

    let painel;
    try {
        painel = await api.painelGestor();
    } catch (erro) {
        mostrarErroCarregamento(mensagemVazia, erro);
        return;
    }

    document.getElementById('valor-total-professores').textContent = painel.totalProfessores;
    document.getElementById('valor-total-alunos').textContent = painel.totalAlunos;
    document.getElementById('valor-total-turmas').textContent = painel.totalTurmas;
    document.getElementById('valor-total-presencas').textContent = painel.totalChamadas;

    corpoTabela.innerHTML = '';

    if (painel.ultimosRegistros.length === 0) {
        mensagemVazia.hidden = false;
        return;
    }

    mensagemVazia.hidden = true;

    painel.ultimosRegistros.forEach(registro => {
        const linha = document.createElement('tr');
        linha.innerHTML = `
            <td>${formatarData(registro.data)}</td>
            <td>${escaparHtml(registro.professorNome)}</td>
            <td>${escaparHtml(registro.turmaNome)}</td>
            <td>${escaparHtml(registro.materia)}</td>
        `;
        corpoTabela.appendChild(linha);
    });
}
