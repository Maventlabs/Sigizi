'use client'
import {useEffect} from 'react'
export function RegisterSw(){useEffect(()=>{if(!('serviceWorker'in navigator))return;const register=()=>{navigator.serviceWorker.register('/sw.js')};if(document.readyState==='complete')register();else window.addEventListener('load',register);return()=>window.removeEventListener('load',register)},[]);return null}
