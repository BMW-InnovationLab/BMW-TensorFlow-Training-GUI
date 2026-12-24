from typing import Any

# field of each schedule that holds the learning rate chosen by the user
BASE_LEARNING_RATE = {'cosine_decay_learning_rate': 'learning_rate_base',
                      'manual_step_learning_rate': 'initial_learning_rate'}

# The networks were trained with batches of 16 to 128 images. With the default batch size of 1
# their learning rates of 0.04 and more often give a model that hardly finds anything.
MAX_DEFAULT_LEARNING_RATE = 0.01


def _get_learning_rate(train_config: Any) -> Any:
    # writing to another optimizer than the one of the network would replace it
    return getattr(train_config.optimizer, train_config.optimizer.WhichOneof('optimizer')).learning_rate


def get_base_learning_rate(train_config: Any) -> float:
    learning_rate: Any = _get_learning_rate(train_config)
    name: str = learning_rate.WhichOneof('learning_rate')
    return getattr(getattr(learning_rate, name), BASE_LEARNING_RATE[name])


def get_default_learning_rate(train_config: Any) -> float:
    return round(min(get_base_learning_rate(train_config), MAX_DEFAULT_LEARNING_RATE), 5)


def set_base_learning_rate(train_config: Any, base_learning_rate: float, training_steps: int) -> None:
    """
    Changes the learning rate but keeps the schedule and the optimizer of the network
    """
    ratio: float = base_learning_rate / get_base_learning_rate(train_config)
    learning_rate: Any = _get_learning_rate(train_config)
    name: str = learning_rate.WhichOneof('learning_rate')
    schedule: Any = getattr(learning_rate, name)

    if name == 'manual_step_learning_rate':
        for step in schedule.schedule:
            step.learning_rate *= ratio
    elif base_learning_rate < schedule.warmup_learning_rate:
        # the warmup must not start above the learning rate
        schedule.warmup_learning_rate *= ratio

    if name == 'cosine_decay_learning_rate':
        # the learning rate is 0 after the end of the schedule, a longer training would learn nothing
        schedule.total_steps = max(schedule.total_steps, training_steps)
    setattr(schedule, BASE_LEARNING_RATE[name], base_learning_rate)
