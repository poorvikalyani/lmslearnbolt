import {
  ArrowUpRight,
  BookOpen,
  ChartNoAxesColumn,
  CircleHelp,
  LayoutGrid,
  Users,
  Zap,
} from "lucide-react";
import HomeMessage from "../localization/HomeMessage.jsx";
import { useHomeCopy } from "../localization/home-copy.js";

const chart = [29, 46, 41, 65, 56, 79, 71, 95];

export default function Dashboard() {
  const { locale } = useHomeCopy();
  const number = new Intl.NumberFormat(locale);
  const percent = new Intl.NumberFormat(locale, { style: "percent" });
  const currency = new Intl.NumberFormat(locale, {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  });
  const compactCurrency = new Intl.NumberFormat(locale, {
    style: "currency",
    currency: "USD",
    notation: "compact",
    maximumFractionDigits: 1,
  });
  const month = new Intl.DateTimeFormat(locale, {
    month: "short",
    timeZone: "UTC",
  });
  const months = chart.map((_, index) =>
    month.format(new Date(Date.UTC(2024, index, 1))),
  );
  return (
    <div className="dashboard-wrap" aria-hidden="true">
      <span className="dashboard-spark dashboard-spark-top">✳</span>
      <span className="dashboard-spark dashboard-spark-bottom">✦</span>
      <div className="dashboard">
        <div className="browser-bar">
          <div className="browser-lights">
            <i />
            <i />
            <i />
          </div>
          <span>
            learnbolt / <HomeMessage>dashboard</HomeMessage>
          </span>
        </div>
        <div className="dashboard-body">
          <div className="dashboard-rail">
            <span className="rail-logo">
              <Zap size={15} fill="currentColor" />
            </span>
            <span className="rail-active">
              <LayoutGrid size={15} />
            </span>
            <span>
              <BookOpen size={15} />
            </span>
            <span>
              <Users size={15} />
            </span>
            <span>
              <ChartNoAxesColumn size={15} />
            </span>
            <span className="rail-help">
              <CircleHelp size={15} />
            </span>
          </div>
          <div className="dashboard-content">
            <div className="dashboard-title">
              <div>
                <div className="dashboard-eyebrow">
                  <HomeMessage>WORKSPACE OVERVIEW</HomeMessage>
                </div>
                <strong>
                  <HomeMessage>Learning dashboard</HomeMessage>
                </strong>
              </div>
              <span className="dashboard-avatar">JD</span>
            </div>
            <div className="dashboard-metrics">
              <div>
                <span>
                  <HomeMessage>Active learners</HomeMessage>
                </span>
                <strong>{number.format(1248)}</strong>
                <small>
                  <ArrowUpRight size={10} />{" "}
                  <HomeMessage values={{ percent: percent.format(0.12) }}>
                    {"{percent} this month"}
                  </HomeMessage>
                </small>
              </div>
              <div>
                <span>
                  <HomeMessage>Completion rate</HomeMessage>
                </span>
                <strong>{percent.format(0.84)}</strong>
                <small>
                  <ArrowUpRight size={10} />{" "}
                  <HomeMessage values={{ percent: percent.format(0.08) }}>
                    {"{percent} this month"}
                  </HomeMessage>
                </small>
              </div>
            </div>
            <div className="dashboard-chart">
              <div className="chart-heading">
                <div>
                  <span>
                    <HomeMessage>Revenue overview</HomeMessage>
                  </span>
                  <strong>
                    <bdi>{currency.format(24680)}</bdi>
                  </strong>
                </div>
                <span className="chart-period">
                  {months[0]} – {months.at(-1)}
                </span>
              </div>
              <div className="chart-area">
                <div className="chart-y">
                  {[8000, 6000, 4000, 2000].map((amount) => (
                    <span dir="auto" key={amount}>
                      {compactCurrency.format(amount)}
                    </span>
                  ))}
                </div>
                <div className="chart-bars">
                  {chart.map((height, index) => (
                    <div key={height} className="chart-column">
                      <span
                        className="chart-bar"
                        style={{ "--bar-height": `${height}%` }}
                      />
                      <span className="chart-month">
                        {locale === "en"
                          ? months[index]
                          : number.format(index + 1)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div className="dashboard-sticker">
        <span>
          <ArrowUpRight size={17} strokeWidth={2.6} />
        </span>{" "}
        <HomeMessage>Keep growing</HomeMessage>
      </div>
    </div>
  );
}
