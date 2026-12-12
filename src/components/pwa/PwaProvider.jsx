/* eslint-disable react-refresh/only-export-components -- context hook belongs to this small provider. */
import { createContext, useContext, useEffect, useState, useSyncExternalStore } from 'react'
import { createPwaController } from '../../lib/pwaRuntime.js'

const PwaContext=createContext(null)
export function PwaProvider({children}) {
  const [controller]=useState(()=>createPwaController(window,{registerWorker:import.meta.env.PROD}))
  useEffect(()=>{controller.start();return()=>controller.destroy()},[controller])
  useEffect(()=>{
    const update=()=>{const color=document.documentElement.classList.contains('dark')?'#161d22':'#ffffff';document.querySelectorAll('meta[name="theme-color"]').forEach(meta=>meta.setAttribute('content',color))}
    update()
    const observer=new MutationObserver(update)
    observer.observe(document.documentElement,{attributes:true,attributeFilter:['class']})
    return()=>observer.disconnect()
  },[])
  const state=useSyncExternalStore(controller.subscribe,controller.getSnapshot,controller.getSnapshot)
  return <PwaContext.Provider value={{...state,install:controller.install,applyUpdate:controller.applyUpdate,dismissReconnect:controller.dismissReconnect,retryWorker:controller.retryWorker}}>{children}</PwaContext.Provider>
}
export const usePwa=()=>useContext(PwaContext)
