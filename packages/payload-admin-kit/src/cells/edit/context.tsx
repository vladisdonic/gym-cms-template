'use client'

import { createContext, type ReactNode, useContext } from 'react'

import { defaultEditLabels, type EditLabels } from './labels'

const EditLabelsContext = createContext<EditLabels>(defaultEditLabels)

/** Texty editorov v bunkách pre celý admin (provider z `withList`). */
export function EditLabelsProvider({
  children,
  labels,
}: {
  children?: ReactNode
  labels?: Partial<EditLabels>
}) {
  return (
    <EditLabelsContext.Provider value={{ ...defaultEditLabels, ...labels }}>
      {children}
    </EditLabelsContext.Provider>
  )
}

export const useEditLabels = () => useContext(EditLabelsContext)
