📱 INSTRÇÕES DE TESTE - HAWKS #9459 LISTENER BLE
================================================

## 1️⃣ TESTE DO CÓDIGO ESP32

### Compilação:
```bash
# No VS Code com PlatformIO:
- Abra a paleta (Ctrl+Shift+P)
- Digite: "PlatformIO: Build"
- Aguarde a compilação
```

### Upload:
```bash
- Na paleta (Ctrl+Shift+P)
- Digite: "PlatformIO: Upload and Monitor"
- Selecione a porta COM
```

### Verificação:
Na serial (115200 baud):
```
Listener - V3.1 iniciado (BLE)
[Aguardando conexão...]
Dispositivo BLE conectado
[Pronto para receber comandos]
```

---

## 2️⃣ TESTE DA INTERFACE WEB

### Abrir o site:
- **Opção 1**: Duplo clique em `iniciar_site.bat`
- **Opção 2**: Abra `web/index.html` diretamente
- **Opção 3**: Navegador: Abra o caminho do arquivo como URL

### Verificar compatibilidade:
```
Navegadores suportados:
✅ Google Chrome 56+
✅ Microsoft Edge 79+
✅ Opera 43+
❌ Firefox (usa Web Bluetooth, mas limitado)
❌ Safari (não suporta Web Bluetooth)
```

### Interface esperada:
```
┌─────────────────────────────────────┐
│   HAWKS #9459 Listener              │  ← Título em estilo tech
│   [Conectar] Desconectado           │  ← Botão e status
└─────────────────────────────────────┘

┌─────────────────────────────────────┐
│   Tech Area                         │
│                                     │
│   [Comando 1] [Comando 2] ...      │  ← 8 botões em grid
│   [Comando 3] [Comando 4] ...      │
│   ...                               │
└─────────────────────────────────────┘

┌─────────────────────────────────────┐
│   Projeto criado pela equipe HAWKS!  │  ← Rodapé
└─────────────────────────────────────┘
```

---

## 3️⃣ TESTE DE CONEXÃO BLE

### Passo 1: Preparação
1. ESP32 ligado e rodando o código BLE
2. Site aberto no navegador suportado
3. Localização ativada (necessária para BLE)

### Passo 2: Conexão
1. Clique no botão "Conectar"
2. Busca de dispositivos (5-10 segundos)
3. Selecione "Listener - V3.1"
4. Clique em "Conectar"

### Passo 3: Feedback
```
✅ Sucesso:
   - Botão muda para "Desconectar"
   - Status muda para "Conectado" (verde)
   - Botões de comando ficam ativos
   - Serial mostra: "Dispositivo BLE conectado"

❌ Falha:
   - Mensagem de erro no navegador
   - Serial mostra erro
   - Verifique: WiFi 2.4GHz, distância, drivers
```

---

## 4️⃣ TESTE DE COMANDOS

### Teste básico:
1. Conecte-se via BLE
2. Clique em "Comando 1"
3. Verifique movimento dos motores
4. Verifique serial: "Comando 1 recebido"

### Teste todos os comandos:
```
Comando 1: moveMotorsByRevolutions(2.5, 1.5)
Comando 2: moveMotorsByRevolutions(3.2, 2.0)
Comando 3: moveMotorsByRevolutions(0, 3.0)
Comando 4: moveMotorsByRevolutions(0, 1.5)
Comando 5: moveMotorsByRevolutions(3.0, 0)
Comando 6: moveMotorsByRevolutions(1.5, 0)
Comando 7: moveMotorsByRevolutions(2.0, 2.0)  ← NOVO
Comando 8: moveMotorsByRevolutions(1.0, 1.0)  ← NOVO
```

---

## 5️⃣ TROUBLESHOOTING

### "Nenhum dispositivo encontrado"
- [ ] ESP32 está ligado?
- [ ] Código BLE foi feito upload?
- [ ] Serial mostra "Listener - V3.1 iniciado"?
- [ ] Localização do navegador está ativada?
- [ ] Tente reiniciar o ESP32

### "Desconecta rapidamente"
- [ ] Reduz interferência WiFi (mude de canal)
- [ ] Aumente a distância do receptor WiFi
- [ ] Verifique se há muitos dispositivos BLE próximos
- [ ] Tente aproximar o computador do ESP32

### "Comando não funciona"
- [ ] Status mostra "Conectado"?
- [ ] Motores estão energizados?
- [ ] Verifique GPIO (ENA, IN1, IN2, etc.)
- [ ] Teste comando pelo Serial Monitor

### "Site não abre"
- [ ] O arquivo `web/index.html` existe?
- [ ] Caminho está correto em `iniciar_site.bat`?
- [ ] Tente abrir o arquivo manualmente

---

## 6️⃣ MODO DE DESENVOLVIMENTO

### Debugar no navegador:
```
F12 → Console
- Veja mensagens de log
- Veja erros de conexão
- Teste manualmente via console
```

### Exemplo de teste no console:
```javascript
// Verificar se BLE é suportado
navigator.bluetooth ? console.log("BLE OK") : console.log("BLE não suportado");

// Verificar estado de conexão
bleDevice ? console.log("Conectado") : console.log("Desconectado");
```

### Editar comandos:
Abra `script.js` e altere os valores de `moveMotorsByRevolutions()`

---

## 7️⃣ PERFORMANCE & OTIMIZAÇÕES

### Latência:
- BLE tem ~20-100ms de latência
- Suficiente para controle de motores
- Se precisar mais rápido, considere WiFi

### Bateria (se móvel):
- Desconecte quando não estiver usando
- O ESP32 entra em deep sleep se não conectado

### Range de BLE:
- Típico: 10-100 metros
- Em espaço aberto: até 240 metros
- Paredes reduzem alcance 10-30%

---

## 📋 CHECKLIST FINAL

Para produção / entrega:

- [ ] Código ESP32 compila sem erros
- [ ] Serial mostra "Listener - V3.1 iniciado (BLE)"
- [ ] Dispositivo aparece em buscas BLE
- [ ] Site carrega sem erros
- [ ] Botão "Conectar" funciona
- [ ] Todos os 8 comandos executam
- [ ] Status de conexão atualiza
- [ ] Design visual está ok
- [ ] `iniciar_site.bat` abre o site
- [ ] Documentação está completa

---

✨ **Tudo pronto para usar!**
**Desenvolvido pela equipe HAWKS**
