# HAWKS #9459 Listener - Guia de Configuração

## Alterações Realizadas

### 1. **Conversão para Bluetooth Low Energy (BLE)**
- Substituído `BluetoothSerial` por `BLEDevice` e `BLEServer`
- Implementado UUID de serviço e característica
- Adicionada classe de callbacks para gerenciar conexões

### 2. **Adição de 2 Novos Comandos**
- Comando 7: moveMotorsByRevolutions(2.0, 2.0)
- Comando 8: moveMotorsByRevolutions(1.0, 1.0)
- Total: 8 comandos disponíveis

### 3. **Interface Web**
Criada uma interface web moderna com:
- Design tech com cores preto, vermelho e cinza
- Botões com bordas neon vermelhas
- Efeito blur/semi-opaco
- 3 seções principais:
  1. **Título**: HAWKS #9459 Listener (com botão conectar)
  2. **Tech Area**: 8 botões de comandos
  3. **Footer**: Créditos da equipe HAWKS

## Como Usar

### Configuração do ESP32

1. **Atualizar platformio.ini** (adicione se necessário):
```ini
lib_deps = 
    ESP32-BLE-Arduino
    BLE-for-Arduino
```

2. **Compilar e fazer upload do código**:
- Abra o projeto no VS Code com PlatformIO
- Execute: `Upload`

3. **Verificar a serial** para confirmar:
   - "Listener - V3.1 iniciado (BLE)"

### Usando a Interface Web

1. **Iniciar o site**:
   - Execute `iniciar_site.bat`
   - Ou abra `web/index.html` diretamente no navegador

2. **Conectar ao dispositivo**:
   - Clique no botão "Conectar"
   - Selecione "Listener - V3.1" na lista de dispositivos
   - Clique em "Conectar"

3. **Enviar Comandos**:
   - Use os botões de Comando 1-8 para executar os movimentos
   - O status de conexão muda para "Conectado" quando bem-sucedido

## Requisitos

### Hardware
- ESP32 (Dev Kit recomendado)
- 2 motores com controlador
- 2 encoders
- Fonte de alimentação adequada

### Software - Navegador
- **Chrome** 56+, **Edge** 79+, ou **Opera** 43+
- Suporte a Web Bluetooth API

### Software - Desenvolvimento
- VS Code
- PlatformIO Extension
- Arduino Framework para ESP32

## Nomes e UUIDs

- **Nome do Dispositivo BLE**: Listener - V3.1
- **Service UUID**: 12345678-1234-1234-1234-123456789012
- **Characteristic UUID**: 87654321-4321-4321-4321-210987654321

## Troubleshooting

### Dispositivo não aparece
- Verifique se o ESP32 está ligado
- Confirme o nome do dispositivo: "Listener - V3.1"
- Reinicie o ESP32

### Conexão cai
- Aumente a distância do seu dispositivo
- Verifique interferência de WiFi em 2.4GHz
- Reinicie o navegador

### Comandos não funcionam
- Verifique se está conectado (status mostra "Conectado")
- Verifique o Serial Monitor do VS Code para erros
- Certifique-se que os motores estão energizados

## Estrutura de Arquivos

```
web/
├── index.html      # Interface principal
├── style.css       # Estilos (cores, efeitos, layout)
└── script.js       # Lógica BLE e comunicação

src/
└── main.cpp        # Código ESP32 (BLE)

iniciar_site.bat    # Script para abrir o site
```

---
**Desenvolvido pela equipe HAWKS!**
