#include <dummy.h>

#include <BLEDevice.h>
#include <BLEServer.h>
#include <BLEUtils.h>
#include <BLE2902.h>
#include <EEPROM.h>

#define SERVICE_UUID        "12345678-1234-1234-1234-123456789012"
#define CHARACTERISTIC_UUID "87654321-4321-4321-4321-210987654321"

BLECharacteristic *pCharacteristic;
BLEServer *pServer;
bool deviceConnected = false;

void writeCommandToEEPROM(char E);
void executeCommandsFromEEPROM();
void executeCommand(char F);

#define ENA 25
#define IN1 32
#define IN2 33
#define ENB 14
#define IN3 26
#define IN4 27
#define ENCODER_A 34
#define ENCODER_B 35

// Canais LEDC para PWM (ESP32 arduino-esp32 v3+)
#define PWM_CHANNEL_A 0
#define PWM_CHANNEL_B 1
#define PWM_FREQ      1000
#define PWM_RESOLUTION 8   // 8 bits = 0-255

#define EEPROM_START_ADDRESS 2
#define NUM_COMMANDS_ADDRESS 0

#define KP_POS 2.5
#define KI_POS 0.05
#define KD_POS 0.8

#define KP_SYNC 1.5
#define KI_SYNC 0.02
#define KD_SYNC 0.5

#define BASE_SPEED 180

volatile long encoderCountA = 0;
volatile long encoderCountB = 0;

bool previousStorageMode = false;
bool storageMode = false;
bool commandsExecuted = false;

unsigned long lastPrintTime = 0;
const unsigned long printInterval = 100;

float integralA = 0;
float lastErrorA = 0;

float integralB = 0;
float lastErrorB = 0;

float integralSync = 0;
float lastErrorSync = 0;


class MyServerCallbacks: public BLEServerCallbacks {
    void onConnect(BLEServer* pServer) {
      deviceConnected = true;
      Serial.println("Dispositivo BLE conectado");
    };
    void onDisconnect(BLEServer* pServer) {
      deviceConnected = false;
      Serial.println("Dispositivo BLE desconectado");
      pServer->startAdvertising();
    }
};

class MyCharacteristicCallbacks: public BLECharacteristicCallbacks {
    void onWrite(BLECharacteristic *pCharacteristic) {
      std::string value = pCharacteristic->getValue();
      if (value.length() > 0) {
        char c = value[0];
        if (c == 'F' || c == '7') {
          storageMode = true;
          EEPROM.write(NUM_COMMANDS_ADDRESS, 0);
          EEPROM.commit();
          commandsExecuted = false;
          Serial.println("Modo Gravação ativado - EEPROM limpa");
        } else if (c == 'E' || c == '8') {
          storageMode = false;
          commandsExecuted = false;
          Serial.println("Modo Execução ativado - executando sequência");
        } else if (c == 'A') {
          EEPROM.write(NUM_COMMANDS_ADDRESS, 0);
          EEPROM.commit();
          Serial.println("Comando A: EEPROM LIMPA - Todos os comandos foram deletados");
        } else if (c == 'B') {
          Serial.println("Comando B: Modo imediato ativado - próximos comandos serão gravados");
          EEPROM.write(NUM_COMMANDS_ADDRESS, 0);
          EEPROM.commit();
          storageMode = true;
        } else if (storageMode && c >= '0' && c <= '9') {
          writeCommandToEEPROM(c);
          Serial.print("Comando ");
          Serial.print(c);
          Serial.println(" salvo na EEPROM");
        } else if (!storageMode && c >= '0' && c <= '9') {
          Serial.print("Executando comando imediato: ");
          Serial.println(c);
          executeCommand(c);
        }
      }
    }
};

void IRAM_ATTR countEncoderA() {
  encoderCountA++;
}


void IRAM_ATTR countEncoderB() {
  encoderCountB++;
}


void setup() {
  Serial.begin(115200);
  EEPROM.begin(500);

  // Configurar canais PWM LEDC
  ledcSetup(PWM_CHANNEL_A, PWM_FREQ, PWM_RESOLUTION);
  ledcAttachPin(ENA, PWM_CHANNEL_A);

  ledcSetup(PWM_CHANNEL_B, PWM_FREQ, PWM_RESOLUTION);
  ledcAttachPin(ENB, PWM_CHANNEL_B);

  // Configurar BLE
  BLEDevice::init("Listener - V3.1");
  pServer = BLEDevice::createServer();
  pServer->setCallbacks(new MyServerCallbacks());

  BLEService *pService = pServer->createService(SERVICE_UUID);
  pCharacteristic = pService->createCharacteristic(
                      CHARACTERISTIC_UUID,
                      BLECharacteristic::PROPERTY_READ |
                      BLECharacteristic::PROPERTY_WRITE |
                      BLECharacteristic::PROPERTY_NOTIFY
                    );

  pCharacteristic->addDescriptor(new BLE2902());
  pCharacteristic->setCallbacks(new MyCharacteristicCallbacks());
  pCharacteristic->setValue("Ready");

  pService->start();
  BLEAdvertising *pAdvertising = BLEDevice::getAdvertising();
  pAdvertising->addServiceUUID(SERVICE_UUID);
  pAdvertising->setScanResponse(true);
  pAdvertising->setMinPreferred(0x20);
  pAdvertising->setMaxPreferred(0xff);
  pAdvertising->setAppearance(0x0380);
  BLEDevice::startAdvertising();

  Serial.println("Listener - V3.1 iniciado (BLE)");
  Serial.println("Procure por: Listener - V3.1");

  pinMode(IN1, OUTPUT);
  pinMode(IN2, OUTPUT);
  pinMode(IN3, OUTPUT);
  pinMode(IN4, OUTPUT);

  pinMode(ENCODER_A, INPUT);
  pinMode(ENCODER_B, INPUT);

  attachInterrupt(digitalPinToInterrupt(ENCODER_A), countEncoderA, RISING);
  attachInterrupt(digitalPinToInterrupt(ENCODER_B), countEncoderB, RISING);

  int numCommands = EEPROM.read(NUM_COMMANDS_ADDRESS);
  storageMode = true;
}


void loop() {
  if (!storageMode && !commandsExecuted && deviceConnected) {
    executeCommandsFromEEPROM();
    commandsExecuted = true;
  }
  delay(100);
}


void writeCommandToEEPROM(char command) {
  int numCommands = EEPROM.read(NUM_COMMANDS_ADDRESS);
  
  int address = EEPROM_START_ADDRESS + numCommands;
  EEPROM.write(address, command);
  EEPROM.write(NUM_COMMANDS_ADDRESS, numCommands + 1);
  EEPROM.commit();
}


void executeCommandsFromEEPROM() {
  int numCommands = EEPROM.read(NUM_COMMANDS_ADDRESS);
  Serial.print("Executando ");
  Serial.print(numCommands);
  Serial.println(" comandos da EEPROM...");
  
  for (int i = 0; i < numCommands; i++) {
    int address = EEPROM_START_ADDRESS + i;
    char command = EEPROM.read(address);
    if (command >= '0' && command <= '9') {
      Serial.print("Executando comando ");
      Serial.print(i + 1);
      Serial.print(": ");
      Serial.println(command);
      executeCommand(command);
    }
    delay(500);
  }
  Serial.println("Sequência de comandos concluída!");
}


void printEncoderCounts(long targetA, long targetB, int syncError) {
  unsigned long currentTime = millis();
  if (currentTime - lastPrintTime >= printInterval) {
    Serial.print("A: ");
    Serial.print(encoderCountA);
    Serial.print("/");
    Serial.print(targetA);
    Serial.print(" | B: ");
    Serial.print(encoderCountB);
    Serial.print("/");
    Serial.print(targetB);
    Serial.print(" | Diferenca: ");
    Serial.println(syncError);
    lastPrintTime = currentTime;
  }
}


int calculatePID(float error, float &integral, float &lastError, float kp, float ki, float kd) {
  float P = kp * error;
  
  integral += error;
  integral = constrain(integral, -50, 50);
  float I = ki * integral;
  
  float derivative = error - lastError;
  float D = kd * derivative;
  
  lastError = error;
  
  int correction = P + I + D;
  return correction;
}


void setMotorA(int pwm, bool forward) {
  ledcWrite(PWM_CHANNEL_A, pwm);
  digitalWrite(IN1, forward ? HIGH : LOW);
  digitalWrite(IN2, forward ? LOW : HIGH);
}

void setMotorB(int pwm, bool forward) {
  ledcWrite(PWM_CHANNEL_B, pwm);
  digitalWrite(IN3, forward ? HIGH : LOW);
  digitalWrite(IN4, forward ? LOW : HIGH);
}

void moveMotorsByRevolutions(float revolutionsA, float revolutionsB) {
  encoderCountA = 0;
  encoderCountB = 0;
  
  integralA = 0;
  lastErrorA = 0;
  integralB = 0;
  lastErrorB = 0;
  integralSync = 0;
  lastErrorSync = 0;

  bool directionAForward = revolutionsA >= 0;
  bool directionBForward = revolutionsB >= 0;
  long targetA = abs(revolutionsA) * 44;
  long targetB = abs(revolutionsB) * 44;

  while (encoderCountA < targetA || encoderCountB < targetB) {
    float errorA = targetA - encoderCountA;
    float errorB = targetB - encoderCountB;

    printEncoderCounts(targetA, targetB, encoderCountA - encoderCountB);

    int pwmA = 0;
    int pwmB = 0;

    if (encoderCountA < targetA) {
      int posCorrection = calculatePID(errorA, integralA, lastErrorA, KP_POS, KI_POS, KD_POS);
      pwmA = constrain(BASE_SPEED + posCorrection, 0, 255);
      setMotorA(pwmA, directionAForward);
    } else {
      ledcWrite(PWM_CHANNEL_A, 0);
      digitalWrite(IN1, LOW);
      digitalWrite(IN2, LOW);
      integralA = 0;
    }

    if (encoderCountB < targetB) {
      int posCorrection = calculatePID(errorB, integralB, lastErrorB, KP_POS, KI_POS, KD_POS);
      pwmB = constrain(BASE_SPEED + posCorrection, 0, 255);
      setMotorB(pwmB, directionBForward);
    } else {
      ledcWrite(PWM_CHANNEL_B, 0);
      digitalWrite(IN3, LOW);
      digitalWrite(IN4, LOW);
      integralB = 0;
    }

    delay(10);
  }

  setMotorA(0, true);
  setMotorB(0, true);
}

void executeCommand(char c) {
  switch (c) {
    case '1': moveMotorsByRevolutions(1.5, 1.5); break;
    case '2': moveMotorsByRevolutions(3.0, 3.0); break;
    case '3': moveMotorsByRevolutions(4.5, 4.5); break;
    case '4': moveMotorsByRevolutions(1.0, 3.0); break;
    case '5': moveMotorsByRevolutions(0.5, 1.5); break;
    case '6': moveMotorsByRevolutions(3.0, 1.0); break;
    case '7': moveMotorsByRevolutions(1.5, 0.5); break;
  }
}
