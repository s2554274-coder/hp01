// Firebase Configuration
// 사용자가 제공한 설정값입니다.

const firebaseConfig = {
    apiKey: "AIzaSyCMCWhurrpSO3wnskXUygySuX92l07Ec8A",
    authDomain: "hp01-bfe12.firebaseapp.com",
    projectId: "hp01-bfe12",
    storageBucket: "hp01-bfe12.firebasestorage.app", // .appspot.com 또는 .firebasestorage.app
    messagingSenderId: "102178018372",
    appId: "1:102178018372:web:6a5c1e751b30711b3a1811",
    measurementId: "G-GH149Y1QFT"
};

// 전역 변수로 설정하여 index.html의 module script에서 접근 가능하게 함
window.firebaseConfig = firebaseConfig;
