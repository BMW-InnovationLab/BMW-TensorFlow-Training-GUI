export interface BasicConfig {
  num_classes: number | null;
  batch_size: number | null;
  learning_rate: number | null;
  checkpoint_name: string | null;
  width: number | null;
  height: number | null;
  network_architecture: string;
  training_steps: number;
  eval_steps: number;
  name: string;
  allow_growth: boolean;
}
