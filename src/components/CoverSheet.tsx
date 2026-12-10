export interface CoverEntry {
  label: string
  sub: string
  page: number
}

export interface CoverData {
  company: string
  title: string
  titleCn: string
  date: string
  entries: CoverEntry[]
}

export function CoverSheet({ data }: { data: CoverData }) {
  return (
    <div className="tpl cover">
      <div className="cover-inner">
        {data.company && <div className="cover-company">{data.company}</div>}
        <div>
          <h1 className="cover-title">{data.title}</h1>
          <h2 className="cover-title-cn">{data.titleCn}</h2>
          <div className="cover-goldbar" />
          <div className="cover-date">{data.date}</div>
        </div>
        <div className={`cover-contents${data.entries.length > 6 ? '' : ' single'}`}>
          {data.entries.map(e => (
            <div className="cover-entry" key={`${e.label}-${e.page}`}>
              <span className="no">{String(e.page - 1).padStart(2, '0')}</span>
              <span className="lbl">{e.label}</span>
              {e.sub && <span className="sub">{e.sub}</span>}
              <span className="dots" />
              <span className="pg">P{e.page}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
