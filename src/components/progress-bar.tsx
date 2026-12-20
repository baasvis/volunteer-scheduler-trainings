import { Progress } from "@/components/ui/progress";

type Props = {
  value: number;
  max: number;
};

export const ProgressBar = ({ value, max }: Props) => (
  <Progress.Root value={Math.min(value, max)} max={Math.max(max, 1)}>
    <Progress.Track>
      <Progress.Range />
    </Progress.Track>
  </Progress.Root>
);
