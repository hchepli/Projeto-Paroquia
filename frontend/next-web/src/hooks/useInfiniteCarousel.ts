import { useState } from "react";

interface UseInfiniteCarouselOptions {
  itemCount: number;
}

export function useInfiniteCarousel({ itemCount }: UseInfiniteCarouselOptions) {
  const [index, setIndex] = useState(itemCount);
  const [withTransition, setWithTransition] = useState(false);
  const [prevItemCount, setPrevItemCount] = useState(itemCount);

  // Ressincroniza o índice sempre que itemCount mudar (ex: 0 -> 7 quando o mock/API resolve).
  if (itemCount !== prevItemCount) {
    setPrevItemCount(itemCount);
    setWithTransition(false);
    setIndex(itemCount);
  }

  const handleNext = () => {
    setWithTransition(true);
    setIndex((prev) => prev + 1);
  };

  const handlePrevious = () => {
    setWithTransition(true);
    setIndex((prev) => prev - 1);
  };

  const handleTransitionEnd = () => {
    if (index >= itemCount * 2) {
      setWithTransition(false);
      setIndex(index - itemCount);
    } else if (index < itemCount) {
      setWithTransition(false);
      setIndex(index + itemCount);
    }
  };

  return { index, withTransition, handleNext, handlePrevious, handleTransitionEnd };
}