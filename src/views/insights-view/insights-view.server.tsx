import config from "@payload-config";
import { DefaultTemplate } from "@payloadcms/next/templates";
import { type AdminViewProps, getPayload } from "payload";
import { css, cx } from "styled-system/css";
import { gutterX, gutterY, muted } from "@/components/ui/utils";
import { countCardViews } from "@/lib/engagement/card-views";
import { computeInsights } from "@/lib/engagement/insights";
import { loadEngagement, loadNextTrainings } from "@/lib/engagement/load";
import { isSession } from "@/lib/engagement/sessions";
import { daysAgo, formatDay } from "@/lib/engagement/shifts";
import { LENGTH_TEXT } from "@/lib/trainings/summary";
import { format } from "@/utils/tz-format";
import { BarList } from "./bar-list";
import { InsightsSection, StatTile } from "./insights-section";
import { InsightsTable } from "./insights-table";
import { SkillRow } from "./skill-row";

const pct = (fraction: number | null) =>
  fraction === null ? "—" : `${Math.round(fraction * 100)}%`;

const monthLabel = (key: string) =>
  format(new Date(`${key}-15T12:00:00Z`), "MMM yyyy");

export const InsightsView = ({
  initPageResult,
  params,
  searchParams,
}: AdminViewProps) => (
  <DefaultTemplate
    i18n={initPageResult.req.i18n}
    locale={initPageResult.locale}
    params={params}
    payload={initPageResult.req.payload}
    permissions={initPageResult.permissions}
    searchParams={searchParams}
    user={initPageResult.req.user || undefined}
    visibleEntities={initPageResult.visibleEntities}
  >
    <div className={cx(gutterX, gutterY)}>
      {initPageResult.req.user?.roles === "admin" ? (
        <Insights />
      ) : (
        <p>Only admins can see volunteer insights.</p>
      )}
    </div>
  </DefaultTemplate>
);

const Insights = async () => {
  const payload = await getPayload({ config });
  const data = await loadEngagement(payload);
  const insights = computeInsights(data);
  const { totals, returnRate, noShows90 } = insights;

  const [cardViews, nextTrainings] = await Promise.all([
    countCardViews(daysAgo(data.now, 30)),
    loadNextTrainings(
      payload,
      data.skills.filter(isSession).map((skill) => skill.id),
      data.now,
    ),
  ]);

  // Most people waiting first: the trainings worth planning or pairing next.
  const demand = insights.skillDemand
    .filter(({ skill }) => skill.active)
    .sort((a, b) => b.ready - a.ready);
  const sessions = demand.filter(({ skill }) => isSession(skill));
  const onShift = demand.filter(({ skill }) => !isSession(skill));

  return (
    <>
      <div
        className={css({
          display: "flex",
          justifyContent: "space-between",
          alignItems: "baseline",
          flexWrap: "wrap",
          gap: "3",
        })}
      >
        <h1>Volunteer insights</h1>
        <a href="/api/admin/volunteers" download>
          Download all volunteers (spreadsheet)
        </a>
      </div>
      <p className={muted}>
        A shift counts once it is over, unless a coordinator marked a no-show.
        Regular = {data.settings.regularMinShifts}+ shifts in the last{" "}
        {data.settings.regularWindowDays} days (change this in{" "}
        <a href="/admin/globals/volunteer-settings">Volunteer settings</a>).
      </p>

      <InsightsSection>
        <div
          className={css({
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(12rem, 1fr))",
            gap: "3",
          })}
        >
          <StatTile
            label="Active, last 30 days"
            value={totals.active30}
            note={`${totals.active90} in the last 90 days`}
          />
          <StatTile label="Regulars right now" value={totals.regulars} />
          <StatTile
            label="New this month"
            value={totals.newThisMonth}
            note={`${totals.newLastMonth} last month`}
          />
          <StatTile
            label="Came back within 60 days"
            value={pct(returnRate.rate)}
            note={`${returnRate.returned} of ${returnRate.eligible} first-timers`}
          />
          <StatTile
            label="Shifts per active volunteer"
            value={totals.shiftsPerActiveVolunteer90.toFixed(1)}
            note="last 90 days"
          />
          <StatTile
            label="No-shows"
            value={pct(noShows90.rate)}
            note={`${noShows90.noShows} of ${noShows90.total} signups, last 90 days`}
          />
          <StatTile
            label="Regular card opened"
            value={cardViews.views}
            note={`by ${cardViews.volunteers} ${cardViews.volunteers === 1 ? "volunteer" : "volunteers"}, last 30 days`}
          />
        </div>
      </InsightsSection>

      <InsightsSection
        title="From sign-up to regular"
        description="How far people get. Each line is a smaller group than the one above."
      >
        <BarList
          bars={insights.funnel.map((step) => ({
            label: step.label,
            value: step.count,
          }))}
        />
      </InsightsSection>

      <InsightsSection
        title="Do new volunteers keep coming?"
        description="Grouped by the month of their first shift: how many of them volunteered again 1, 2 and 3 months later."
      >
        <InsightsTable
          head={[
            "First shift in",
            "New volunteers",
            "1 month later",
            "2 months later",
            "3 months later",
          ]}
        >
          {insights.cohorts.map((cohort) => (
            <tr key={cohort.month}>
              <td>{monthLabel(cohort.month)}</td>
              <td>{cohort.size}</td>
              {cohort.stillComing.map((stillComing, monthsLater) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: fixed-length row
                <td key={monthsLater}>
                  {stillComing !== null &&
                    `${stillComing} (${pct(stillComing / cohort.size)})`}
                </td>
              ))}
            </tr>
          ))}
        </InsightsTable>
      </InsightsSection>

      <InsightsSection title="Month by month">
        <InsightsTable
          head={["Month", "Shifts done", "Volunteers", "Of whom new"]}
        >
          {insights.activity.map((month) => (
            <tr key={month.month}>
              <td>{monthLabel(month.month)}</td>
              <td>{month.shifts}</td>
              <td>{month.volunteers}</td>
              <td>{month.newVolunteers}</td>
            </tr>
          ))}
        </InsightsTable>
      </InsightsSection>

      <InsightsSection title="Busiest days (last 90 days)">
        <BarList
          bars={insights.byWeekday90.map((weekday) => ({
            label: weekday.weekday,
            value: weekday.shifts,
          }))}
        />
      </InsightsSection>

      <InsightsSection
        title="People we may be losing"
        description={
          <>
            Did at least {data.settings.regularMinShifts} shifts, but none in
            the last 30 days and nothing booked. A personal message works better
            than a group one;{" "}
            <a href="/admin/collections/messages/create">or write a message</a>{" "}
            with "Not volunteered for 30 days".
          </>
        }
      >
        {insights.lapsed.length === 0 ? (
          <p>Nobody right now.</p>
        ) : (
          <InsightsTable head={["Volunteer", "Shifts", "Last shift"]}>
            {insights.lapsed.slice(0, 50).map(({ volunteer, summary }) => (
              <tr key={volunteer.id}>
                <td>
                  <a href={`/admin/collections/users/${volunteer.id}`}>
                    {volunteer.preferredName}
                  </a>
                </td>
                <td>{summary.totalShifts}</td>
                <td>{formatDay(summary.lastShift)}</td>
              </tr>
            ))}
          </InsightsTable>
        )}
      </InsightsSection>

      <InsightsSection
        title="Sessions to plan"
        description={`Sessions of ${LENGTH_TEXT.long} are the only trainings planned as an event. Ready to learn: has the trainings it builds on and enough shifts, but not this one. Many people ready and none planned: plan that session next.`}
      >
        {data.skills.length === 0 && (
          <p>
            No skills yet.{" "}
            <a href="/admin/collections/skills/create">Add the first one</a>,
            then tick it under "Skills taught" on a training event.
          </p>
        )}
        {data.skills.length > 0 && sessions.length === 0 && (
          <p className={muted}>None yet.</p>
        )}
        {sessions.length > 0 && (
          <InsightsTable
            head={["Training", "Have it", "Ready to learn", "Next session"]}
          >
            {sessions.map((row) => (
              <SkillRow key={row.skill.id} row={row}>
                <NextSession next={nextTrainings.get(row.skill.id)} />
              </SkillRow>
            ))}
          </InsightsTable>
        )}
      </InsightsSection>

      {onShift.length > 0 && (
        <InsightsSection
          title="Trainings on the shift"
          description="Taught during a normal shift by someone who has it, so there is nothing to plan. Ready on their next shift: ready to learn it and signed up for a shift; pair them with someone who has it."
        >
          <InsightsTable
            head={[
              "Training",
              "Have it",
              "Ready to learn",
              "Ready on their next shift",
            ]}
          >
            {onShift.map((row) => (
              <SkillRow key={row.skill.id} row={row}>
                {row.readySoon}
              </SkillRow>
            ))}
          </InsightsTable>
        </InsightsSection>
      )}
    </>
  );
};

type NextSessionProps = {
  next?: { eventId: number; start: Date };
};

const NextSession = ({ next }: NextSessionProps) => {
  if (!next) {
    return <span className={muted}>None planned</span>;
  }

  return (
    <a href={`/admin/collections/events/${next.eventId}`}>
      {format(next.start, "d MMM")}
    </a>
  );
};
