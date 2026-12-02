import React from 'react'

import { ARTICLE } from '@/lib/copy'
import type { ResultsBlock } from '@/payload-types'

/** Tabuľka výsledkov `.results`, hlavička so `scope="col"`. */
export function Results({ rows }: Pick<ResultsBlock, 'rows'>) {
  if (!rows?.length) return null
  const cols = ARTICLE.resultsCols
  return (
    <div className="results-scroll">
      <table className="results">
        <thead>
          <tr>
            <th scope="col">{cols.fighter}</th>
            <th scope="col">{cols.category}</th>
            <th scope="col">{cols.result}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={r.id ?? i}>
              <td>{r.fighter}</td>
              <td>{r.category}</td>
              <td>{r.result}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
