# As Cinzas de Elyndor — pacote Android

Este módulo transforma a versão web do jogo em um aplicativo Android usando WebView.

## Conteúdo
- `app/src/main/assets/www/index.html`: jogo completo e seus scripts.
- `app/src/main/assets/www/assets/`: retratos e recursos locais.
- `app/src/main/java/com/elyndor/game/MainActivity.java`: WebView, armazenamento local e seletor de imagens.
- `app/build/outputs/apk/debug/app-debug.apk`: APK de teste gerado pelo workflow.

## Instalação
Baixe o APK de depuração gerado pelo GitHub Actions, permita a instalação do arquivo no Android e instale-o. O APK de depuração usa o identificador `com.elyndor.game.debug`.

## Compilar
Requisitos: JDK 17, Android SDK 35 e Gradle 8.9.
Execute `gradle assembleDebug` na raiz do projeto.

O jogo usa Tailwind e fontes externas carregadas por HTTPS; a primeira abertura precisa de internet para carregar esses recursos. Os retratos locais ficam dentro do aplicativo. O seletor de foto usa o seletor de imagens do Android.
