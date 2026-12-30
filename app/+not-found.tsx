import React from 'react';
import { Redirect } from 'expo-router';

/** 없는 주소로 열리면 영어 오류 화면 대신 홈으로 보낸다. */
export default function NotFound() {
  return <Redirect href="/" />;
}
