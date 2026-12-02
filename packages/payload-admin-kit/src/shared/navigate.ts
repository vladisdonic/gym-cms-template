/**
 * Navigácia v admine, ktorú vidí ochrana neuložených zmien Payloadu.
 *
 * `usePreventLeave` (LeaveWithoutSaving) zachytáva len kliknutie na `<a>` (capture listener na
 * `document`); `router.push` ho obíde a neuložené zmeny sa stratia bez otázky. Preto sa
 * naviguje cez dočasný odkaz: ak sú zmeny neuložené, Payload klik zastaví a ukáže svoj dialóg
 * (po potvrdení naviguje sám), inak náš listener na odkaze spraví klientskú navigáciu.
 */

type AnchorLike = {
  href: string
  hidden: boolean
  addEventListener: (
    type: 'click',
    listener: (event: { preventDefault: () => void }) => void,
  ) => void
  click: () => void
  remove: () => void
}

export type DocumentLike = {
  createElement: (tag: 'a') => AnchorLike
  body: { appendChild: (node: AnchorLike) => unknown }
}

export const navigate = (
  href: string,
  push: (href: string) => void,
  doc: DocumentLike = document as unknown as DocumentLike,
): boolean => {
  let pushed = false
  const anchor = doc.createElement('a')
  anchor.href = href
  anchor.hidden = true
  anchor.addEventListener('click', (event) => {
    // Nikto klik nezastavil → klientská navigácia namiesto načítania celej stránky.
    event.preventDefault()
    pushed = true
    push(href)
  })
  doc.body.appendChild(anchor)
  try {
    anchor.click()
  } finally {
    anchor.remove()
  }
  // false = klik zastavila ochrana Payloadu (dialóg „Odísť bez uloženia“ rieši Payload).
  return pushed
}
