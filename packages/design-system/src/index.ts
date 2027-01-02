/*
 * The components of the design system, as TypeScript source: the site compiles them along. The
 * styles are in index.css, which the site imports as well.
 */

export { AccountButton, accountButtonTargets } from './components/account-button/AccountButton'
export type { AccountButtonProps } from './components/account-button/AccountButton'
export { screenNameInitials } from './components/account-button/initials'
export { AiLabel } from './components/ai-label/AiLabel'
export type { AiLabelProps } from './components/ai-label/AiLabel'
export { ArticleCard } from './components/article-card/ArticleCard'
export type { ArticleCardProps } from './components/article-card/ArticleCard'
export { Article } from './components/article/Article'
export type { ArticleProps } from './components/article/Article'
export { BarChart } from './components/bar-chart/BarChart'
export type {
  BarChartAxis,
  BarChartAxisLabel,
  BarChartAxisText,
  BarChartBar,
  BarChartByWidthProps,
  BarChartPair,
  BarChartProps,
  BarChartSwatchProps,
  BarChartTrendProps,
  BarChartWithTableProps,
} from './components/bar-chart/BarChart'
export { barChartSliceSteps } from './components/bar-chart/slices'
export type { BarChartSlice, BarChartSliceName, BarChartSliceStep } from './components/bar-chart/slices'
export { BarList } from './components/bar-list/BarList'
export type { BarListLegendPart, BarListLegendProps, BarListProps, BarListRow } from './components/bar-list/BarList'
export { Bar, BarPlace, sharesOf } from './components/bar/Bar'
export { Body } from './components/body/Body'
export type { BodyProps } from './components/body/Body'
export { Button, buttonAppearances, buttonIcons, buttonTypes } from './components/button/Button'
export type { ButtonAppearance, ButtonIcon, ButtonProps, ButtonType } from './components/button/Button'
export { CardColumns } from './components/card-columns/CardColumns'
export type { CardColumnsProps } from './components/card-columns/CardColumns'
export { CardGroup } from './components/card-group/CardGroup'
export type { CardGroupProps } from './components/card-group/CardGroup'
export { CardLink, leavesTheSite } from './components/card-link/CardLink'
export type { CardLinkProps } from './components/card-link/CardLink'
export { Card, cardElements, cardSurfaces } from './components/card/Card'
export type { CardElement, CardGame, CardProps, CardSurface } from './components/card/Card'
export type { CardNoteProps } from './components/card/CardNote'
export type { CardRowProps } from './components/card/CardRow'
export type { CardStripProps, CardStripTone } from './components/card/CardStrip'
export { CareerTimeline } from './components/career-timeline/CareerTimeline'
export type {
  CareerMoment,
  CareerPeriod,
  CareerSeason,
  CareerTimelineProps,
} from './components/career-timeline/CareerTimeline'
export { readerLetterSpacing } from './components/chart/text-width'
export { chartTones } from './components/chart/tones'
export type { ChartTone } from './components/chart/tones'
export { monotonePath, movingAverage, runningAverage } from './components/chart/trend'
export type { TrendCurve } from './components/chart/trend'
export { CheckboxGroup } from './components/checkbox-group/CheckboxGroup'
export type { CheckboxGroupOption, CheckboxGroupProps } from './components/checkbox-group/CheckboxGroup'
export { Chip, ChipList } from './components/chip/Chip'
export type { ChipListProps, ChipProps } from './components/chip/Chip'
export { CodeInput, codeLength } from './components/code-input/CodeInput'
export type { CodeInputProps } from './components/code-input/CodeInput'
export { Contents } from './components/contents/Contents'
export { CountryName } from './components/country-name/CountryName'
export type { CountryNameProps } from './components/country-name/CountryName'
export { Cup } from './components/cup/Cup'
export type { CupProps } from './components/cup/Cup'
export { DataTable } from './components/data-table/DataTable'
export type {
  DataTableCell,
  DataTableColumn,
  DataTableProps,
  DataTableRow,
  DataTableSortFields,
  DataTableTextColumn,
  DataTableTextRow,
} from './components/data-table/DataTable'
export { DescriptionList } from './components/description-list/DescriptionList'
export type {
  DescriptionListItemProps,
  DescriptionListProps,
  DescriptionListRecordProps,
  RecordHolder,
} from './components/description-list/DescriptionList'
export { Disclosure, disclosureAppearances } from './components/disclosure/Disclosure'
export type { DisclosureProps } from './components/disclosure/Disclosure'
export { DiscussionItem } from './components/discussion-item/DiscussionItem'
export type { DiscussionItemProps } from './components/discussion-item/DiscussionItem'
export { Dot, DotLine, dotted } from './components/dot-line/DotLine'
export type { DotLineProps } from './components/dot-line/DotLine'
export { Emphasis } from './components/emphasis/Emphasis'
export { ErrorSummary } from './components/error-summary/ErrorSummary'
export type { ErrorSummaryError, ErrorSummaryProps } from './components/error-summary/ErrorSummary'
export { FieldGroup } from './components/field-group/FieldGroup'
export type { FieldGroupProps } from './components/field-group/FieldGroup'
export { Field } from './components/field/Field'
export type { FieldProps } from './components/field/Field'
export { FigureList } from './components/figure-list/FigureList'
export type { FigureListItemProps, FigureListProps } from './components/figure-list/FigureList'
export { FilterList } from './components/filter-list/FilterList'
export type { FilterListProps } from './components/filter-list/FilterList'
export { Filter } from './components/filter/Filter'
export type { FilterProps } from './components/filter/Filter'
export { averagesOf, formatAverage, formResults, pointsOf } from './components/form-chart/form'
export type { FormResult, PointsPerWin } from './components/form-chart/form'
export { FormChart } from './components/form-chart/FormChart'
export type { FormChartPrevious, FormChartProps } from './components/form-chart/FormChart'
export { FormTable } from './components/form-table/FormTable'
export type { FormTableClub, FormTableMatch, FormTableProps } from './components/form-table/FormTable'
export { FormTimeline } from './components/form-timeline/FormTimeline'
export type { FormTimelineProps } from './components/form-timeline/FormTimeline'
export { Form } from './components/form/Form'
export type { FormProps } from './components/form/Form'
export { ForumQuote } from './components/forum-quote/ForumQuote'
export type { ForumQuoteProps } from './components/forum-quote/ForumQuote'
export { GameHeading } from './components/game-heading/GameHeading'
export type { GameHeadingProps } from './components/game-heading/GameHeading'
export { GameLinks } from './components/game-links/GameLinks'
export type { GameLinkItem, GameLinksProps } from './components/game-links/GameLinks'
export { GameStatusCard } from './components/game-status-card/GameStatusCard'
export type { GameStatusAction, GameStatusCardProps } from './components/game-status-card/GameStatusCard'
export { GradeList } from './components/grade-list/GradeList'
export type { GradedMatch, GradeListProps } from './components/grade-list/GradeList'
export { HeadToHeadCard } from './components/head-to-head-card/HeadToHeadCard'
export type { HeadToHeadCardProps, HeadToHeadTally } from './components/head-to-head-card/HeadToHeadCard'
export { Head } from './components/head/Head'
export type { HeadProps } from './components/head/Head'
export { anchorIdMaxLength, isAnchorId, isOldAnchorId } from './components/heading/anchor'
export { Heading, headingLevels } from './components/heading/Heading'
export type { HeadingLevel, HeadingProps } from './components/heading/Heading'
export { Honeypot } from './components/honeypot/Honeypot'
export type { HoneypotProps } from './components/honeypot/Honeypot'
export { IconButton, iconButtonIcons } from './components/icon-button/IconButton'
export type { IconButtonIcon, IconButtonProps } from './components/icon-button/IconButton'
export { InputTable } from './components/input-table/InputTable'
export type {
  InputTableButton,
  InputTableColumn,
  InputTableField,
  InputTableProps,
  InputTableRow,
} from './components/input-table/InputTable'
export { Input, inputTypes, inputWidths } from './components/input/Input'
export type { InputProps, InputType, InputWidth } from './components/input/Input'
export { InputSuggestions } from './components/input/InputSuggestions'
export type { InputSuggestionsProps } from './components/input/InputSuggestions'
export { JumpBar } from './components/jump-bar/JumpBar'
export type { JumpBarItem, JumpBarProps } from './components/jump-bar/JumpBar'
export { KeyFigures } from './components/key-figures/KeyFigures'
export type { KeyFigure, KeyFiguresProps } from './components/key-figures/KeyFigures'
export { Link, linkIcons } from './components/link/Link'
export type { LinkIcon, LinkProps } from './components/link/Link'
export { List, listElements } from './components/list/List'
export type { ListElement, ListItemProps, ListProps } from './components/list/List'
export { LogInCard } from './components/log-in-card/LogInCard'
export type { LogInCardProps } from './components/log-in-card/LogInCard'
export { Logo } from './components/logo/Logo'
export type { LogoProps } from './components/logo/Logo'
export { MarkRow } from './components/mark-row/MarkRow'
export type { MarkRowMark, MarkRowProps } from './components/mark-row/MarkRow'
export { MatchBars, matchBarsTones } from './components/match-bars/MatchBars'
export type {
  MatchBarsLegendPart,
  MatchBarsLegendProps,
  MatchBarsPlace,
  MatchBarsProps,
  MatchBarsRow,
  MatchBarsTone,
} from './components/match-bars/MatchBars'
export { MatchFigures, matchFiguresUnits } from './components/match-figures/MatchFigures'
export type { MatchFiguresClub, MatchFiguresProps, MatchFiguresRow } from './components/match-figures/MatchFigures'
export { MatchHeader } from './components/match-header/MatchHeader'
export type { MatchHeaderFact, MatchHeaderProps, MatchHeaderScorer } from './components/match-header/MatchHeader'
export { MatchIcon, matchIconNames, matchIconSizes } from './components/match-icon/MatchIcon'
export type { MatchIconName, MatchIconProps, MatchIconSize } from './components/match-icon/MatchIcon'
export { MatchNeighbours } from './components/match-neighbours/MatchNeighbours'
export type {
  MatchNeighbour,
  MatchNeighboursProps,
  MatchNeighbourState,
} from './components/match-neighbours/MatchNeighbours'
export { MatchPenaltySeries } from './components/match-penalty-series/MatchPenaltySeries'
export type {
  MatchPenaltyKick,
  MatchPenaltyResult,
  MatchPenaltyRound,
  MatchPenaltySeriesProps,
} from './components/match-penalty-series/MatchPenaltySeries'
export { matchPenaltyResults } from './components/match-penalty-series/penalty-series'
export { MatchPitch } from './components/match-pitch/MatchPitch'
export type { MatchPitchProps, MatchPitchTeam } from './components/match-pitch/MatchPitch'
export { parseFormation } from './components/match-pitch/pitch-layout'
export { PitchPlayer } from './components/match-pitch/PitchPlayer'
export type {
  PitchPlayerCard,
  PitchPlayerData,
  PitchPlayerGoal,
  PitchPlayerProps,
} from './components/match-pitch/PitchPlayer'
export { PitchSketch } from './components/match-pitch/PitchSketch'
export type { PitchSketchLine, PitchSketchPlayer, PitchSketchProps } from './components/match-pitch/PitchSketch'
export { pitchPlaceNames, PlacePitch } from './components/match-pitch/PlacePitch'
export type { PitchPlaceName, PlacePitchPlace, PlacePitchProps } from './components/match-pitch/PlacePitch'
export { SeasonPitch } from './components/match-pitch/SeasonPitch'
export type { SeasonPitchPlace, SeasonPitchProps, SeasonPitchStarter } from './components/match-pitch/SeasonPitch'
export { MatchScoreBar } from './components/match-score-bar/MatchScoreBar'
export type { MatchScoreBarGoal, MatchScoreBarProps } from './components/match-score-bar/MatchScoreBar'
export { benchSentence, MatchSubstitutes, substituteSentence } from './components/match-substitutes/MatchSubstitutes'
export type {
  MatchBenchPlayer,
  MatchSubstitute,
  MatchSubstitutesGroupProps,
  MatchSubstitutesProps,
} from './components/match-substitutes/MatchSubstitutes'
export { matchPlayerEventKinds, MatchTimeline } from './components/match-timeline/MatchTimeline'
export type {
  MatchPlayerEventKind,
  MatchPlayerName,
  MatchTimelineEvent,
  MatchTimelineProps,
  MatchTimelineScore,
} from './components/match-timeline/MatchTimeline'
export { Match, matchStatuses } from './components/match/Match'
export type { MatchGoal, MatchProps, MatchStatus } from './components/match/Match'
export { Navigation } from './components/navigation/Navigation'
export type { NavigationItem, NavigationProps, NavigationSubitem } from './components/navigation/Navigation'
export { NavigationBar } from './components/navigation/NavigationBar'
export type { NavigationBarEnd, NavigationBarProps, NavigationBarSubitem } from './components/navigation/NavigationBar'
export { NewsItem } from './components/news-item/NewsItem'
export type { NewsItemProps } from './components/news-item/NewsItem'
export { Notice } from './components/notice/Notice'
export type { NoticeProps } from './components/notice/Notice'
export { OnThisDay } from './components/on-this-day/OnThisDay'
export type { OnThisDayMatch, OnThisDayProps } from './components/on-this-day/OnThisDay'
export { OpenGameCards } from './components/open-game-cards/OpenGameCards'
export type { OpenGameCardItem, OpenGameCardsProps } from './components/open-game-cards/OpenGameCards'
export { OutcomeLine } from './components/outcome-line/OutcomeLine'
export type { OutcomeLineProps } from './components/outcome-line/OutcomeLine'
export { OwnPointsCard } from './components/own-points-card/OwnPointsCard'
export type { OwnPointsCardProps, OwnPointsFigure } from './components/own-points-card/OwnPointsCard'
export { Page } from './components/page/Page'
export type {
  PageAnnouncementProps,
  PageBodyProps,
  PageCellProps,
  PageFooterProps,
  PageHeaderProps,
  PageInvitationProps,
  PageMainProps,
  PageProps,
  PageShortcutsItem,
  PageShortcutsProps,
  PageTitleProps,
  PageTopLinkProps,
} from './components/page/Page'
export { Pagination } from './components/pagination/Pagination'
export type { PaginationProps } from './components/pagination/Pagination'
export { PickList } from './components/pick-list/PickList'
export type { PickListGroup, PickListOption, PickListProps } from './components/pick-list/PickList'
export { PlaceCell, sharedPlaces } from './components/place-cell/PlaceCell'
export type { PlaceCellProps } from './components/place-cell/PlaceCell'
export { PlaceContenders } from './components/place-contenders/PlaceContenders'
export type { PlaceContender, PlaceContendersProps, PlaceContest } from './components/place-contenders/PlaceContenders'
export { PlayerFiguresTable } from './components/player-figures-table/PlayerFiguresTable'
export type {
  PlayerFiguresRow,
  PlayerFiguresTableProps,
  PlayerGoalsRow,
} from './components/player-figures-table/PlayerFiguresTable'
export { PlayerList } from './components/player-list/PlayerList'
export type { PlayerListItem, PlayerListProps } from './components/player-list/PlayerList'
export { countryName } from './components/player-name/flags'
export { JoinedNames } from './components/player-name/JoinedNames'
export { PlayerName } from './components/player-name/PlayerName'
export type { PlayerNameProps } from './components/player-name/PlayerName'
export { PredictionCrowd } from './components/prediction-crowd/PredictionCrowd'
export type {
  PredictionCrowdOutcomes,
  PredictionCrowdProps,
  PredictionCrowdScore,
} from './components/prediction-crowd/PredictionCrowd'
export { PredictionList } from './components/prediction-list/PredictionList'
export type {
  PredictionListGuess,
  PredictionListItem,
  PredictionListPart,
  PredictionListProps,
} from './components/prediction-list/PredictionList'
export {
  OutcomeKey,
  outcomeWords,
  predictionOutcomes,
  PredictionOutcomes,
} from './components/prediction-outcomes/PredictionOutcomes'
export type {
  OutcomeKeyProps,
  PredictionOutcome,
  PredictionOutcomeBlock,
  PredictionOutcomePart,
  PredictionOutcomesProps,
} from './components/prediction-outcomes/PredictionOutcomes'
export { PullIndicator } from './components/pull-to-refresh/PullIndicator'
export type { PullIndicatorProps } from './components/pull-to-refresh/PullIndicator'
export { PullToRefresh } from './components/pull-to-refresh/PullToRefresh'
export { RefreshButton } from './components/pull-to-refresh/RefreshButton'
export type { RefreshButtonProps } from './components/pull-to-refresh/RefreshButton'
export { QuestionCard } from './components/question-card/QuestionCard'
export type { QuestionCardGridProps, QuestionCardProps } from './components/question-card/QuestionCard'
export { QuizQuestion } from './components/quiz-question/QuizQuestion'
export type { QuizAnswers, QuizQuestionProps, QuizQuestionResult } from './components/quiz-question/QuizQuestion'
export { RadioGroup } from './components/radio-group/RadioGroup'
export type { RadioGroupOption, RadioGroupProps } from './components/radio-group/RadioGroup'
export { ratingGrades, RatingScale } from './components/rating-scale/RatingScale'
export type { RatingScaleProps } from './components/rating-scale/RatingScale'
export { RecordTable } from './components/record-table/RecordTable'
export type { RecordTableProps, RecordTableRow } from './components/record-table/RecordTable'
export { RefereeList } from './components/referee-list/RefereeList'
export type { RefereeListMatch, RefereeListProps, RefereeListReferee } from './components/referee-list/RefereeList'
export { Root } from './components/root/Root'
export type { RootProps } from './components/root/Root'
export { RoundButton, roundButtonSurfaces } from './components/round-button/RoundButton'
export type { RoundButtonProps, RoundButtonSurface } from './components/round-button/RoundButton'
export { RoundResults } from './components/round-results/RoundResults'
export type { RoundResultsMatch, RoundResultsProps } from './components/round-results/RoundResults'
export { Rule } from './components/rule/Rule'
export type { RuleProps } from './components/rule/Rule'
export { scoreFields, ScoreGrid } from './components/score-grid/ScoreGrid'
export type { ScoreField, ScoreGridProps, ScoreGridValues } from './components/score-grid/ScoreGrid'
export { SeasonNeighbours } from './components/season-neighbours/SeasonNeighbours'
export type { SeasonNeighbour, SeasonNeighboursProps } from './components/season-neighbours/SeasonNeighbours'
export { choosesByKey, SeasonPicker } from './components/season-picker/SeasonPicker'
export type { SeasonPickerOption, SeasonPickerProps } from './components/season-picker/SeasonPicker'
export { SegmentedControl } from './components/segmented-control/SegmentedControl'
export type { SegmentedControlOption, SegmentedControlProps } from './components/segmented-control/SegmentedControl'
export { SegmentedLinks } from './components/segmented-control/SegmentedLinks'
export type { SegmentedLinksOption, SegmentedLinksProps } from './components/segmented-control/SegmentedLinks'
export { Select, selectWidths } from './components/select/Select'
export type { SelectOptionProps, SelectProps, SelectWidth } from './components/select/Select'
export { ShirtNumber } from './components/shirt-number/ShirtNumber'
export type { ShirtNumberProps } from './components/shirt-number/ShirtNumber'
export { ShortFact } from './components/short-fact/ShortFact'
export type { ShortFactProps } from './components/short-fact/ShortFact'
export { hasShortGoal, ShortGoal } from './components/short-goal/ShortGoal'
export type { ShortGoalFacts, ShortGoalProps } from './components/short-goal/ShortGoal'
export { ShortMatch, shortMatchPlace } from './components/short-match/ShortMatch'
export type { ShortMatchProps } from './components/short-match/ShortMatch'
export { ShortStaff } from './components/short-staff/ShortStaff'
export type { ShortStaffProps } from './components/short-staff/ShortStaff'
export { ShowAll } from './components/show-all/ShowAll'
export type { ShowAllProps } from './components/show-all/ShowAll'
export { SignLegend, type SignLegendProps } from './components/sign-legend/SignLegend'
export { sizes } from './components/size'
export type { Size } from './components/size'
export { SourcesDisclosure } from './components/sources-disclosure/SourcesDisclosure'
export type { SourcesDisclosurePage, SourcesDisclosureProps } from './components/sources-disclosure/SourcesDisclosure'
export { SplitBar, splitBarTones } from './components/split-bar/SplitBar'
export type { SplitBarLegendProps, SplitBarPart, SplitBarProps, SplitBarTone } from './components/split-bar/SplitBar'
export { StandingsTable } from './components/standings-table/StandingsTable'
export type { StandingsTableProps, StandingsTableRow } from './components/standings-table/StandingsTable'
export { StandoutResultsTable } from './components/standout-results-table/StandoutResultsTable'
export type {
  StandoutResultsCell,
  StandoutResultsTableProps,
  StandoutResultsTableRow,
} from './components/standout-results-table/StandoutResultsTable'
export { StatisticsCard } from './components/statistics-card/StatisticsCard'
export type { StatisticsCardProps, StatisticsFigure } from './components/statistics-card/StatisticsCard'
export { StoryQuote } from './components/story-quote/StoryQuote'
export type { StoryQuoteProps } from './components/story-quote/StoryQuote'
export { StreakTable } from './components/streak-table/StreakTable'
export type { StreakTableProps, StreakTableRow } from './components/streak-table/StreakTable'
export { Strong } from './components/strong/Strong'
export { Switch } from './components/switch/Switch'
export type { SwitchProps } from './components/switch/Switch'
export { legendOf, type LegendSign, signedNumber, tableColumns, tableLegend } from './components/table-columns'
export type { MoreColumn, TableColumn } from './components/table-columns'
export { Tag, tagTones } from './components/tag/Tag'
export type { TagProps } from './components/tag/Tag'
export { TaskList } from './components/task-list/TaskList'
export type { Task, TaskListProps } from './components/task-list/TaskList'
export { Text, textAppearances, textElements } from './components/text/Text'
export type { TextAppearance, TextElement, TextProps } from './components/text/Text'
export { Textarea } from './components/textarea/Textarea'
export type { TextareaProps } from './components/textarea/Textarea'
export { ThemeButton } from './components/theme-button/ThemeButton'
export type { ThemeButtonProps } from './components/theme-button/ThemeButton'
export { Tile, tileLevels } from './components/tile/Tile'
export type { TileGridProps, TileIcon, TileLevel, TileProps } from './components/tile/Tile'
export { Time } from './components/time/Time'
export type { TimeProps } from './components/time/Time'
export { Tooltip } from './components/tooltip/Tooltip'
export type { TooltipProps } from './components/tooltip/Tooltip'
export { TopScorersTable } from './components/top-scorers-table/TopScorersTable'
export type {
  TopScorersTableGoal,
  TopScorersTableMatch,
  TopScorersTableProps,
  TopScorersTableRow,
} from './components/top-scorers-table/TopScorersTable'
export { Winner, winnerAppearances } from './components/winner/Winner'
export type { WinnerProps } from './components/winner/Winner'
export { YearCards } from './components/year-cards/YearCards'
export type { YearCardItem, YearCardsProps } from './components/year-cards/YearCards'
