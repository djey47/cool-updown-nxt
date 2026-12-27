interface CardProps {
  children: React.ReactNode;
}

const Card = ({ children }: CardProps) => {
  return (
    <div className="relative z-0 flex h-auto w-full max-w-80 flex-col rounded bg-indigo-950 p-2 drop-shadow focus-within:z-50 lg:h-full lg:w-80">
      { children }
    </div>
  );
};

export default Card;
