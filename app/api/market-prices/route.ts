import { NextResponse } from "next/server";

import { createClient } from "@/lib/supabase/server";

type MarketPriceRequest = {
  symbols?: unknown;
};

type TwelveDataSinglePrice = {
  price?: string;
  code?: number;
  message?: string;
  status?: string;
};

type TwelveDataBatchResponse = Record<
  string,
  TwelveDataSinglePrice
>;

const MAX_SYMBOLS = 8;
const MAX_SYMBOL_LENGTH = 32;

function isRecord(
  value: unknown,
): value is Record<string, unknown> {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value)
  );
}

function normalizeSymbols(
  value: unknown,
) {
  if (!Array.isArray(value)) {
    return {
      symbols: [] as string[],
      error:
        "Symbols must be provided as an array.",
    };
  }

  if (
    value.some(
      (symbol) =>
        typeof symbol !== "string",
    )
  ) {
    return {
      symbols: [] as string[],
      error:
        "Every ticker symbol must be a string.",
    };
  }

  const normalized =
    Array.from(
      new Set(
        value
          .map((symbol) =>
            (symbol as string)
              .trim()
              .toUpperCase(),
          )
          .filter(Boolean),
      ),
    );

  const invalidSymbol =
    normalized.find(
      (symbol) =>
        symbol.length >
          MAX_SYMBOL_LENGTH ||
        symbol.includes(","),
    );

  if (invalidSymbol) {
    return {
      symbols: [] as string[],
      error:
        "One or more ticker symbols are invalid.",
    };
  }

  return {
    symbols: normalized,
    error: "",
  };
}

function getValidPrice(
  value: unknown,
) {
  const price = Number(value);

  return (
    Number.isFinite(price) &&
    price > 0
  )
    ? price
    : null;
}

export async function POST(
  request: Request,
) {
  try {
    const supabase =
      await createClient();

    const {
      data: userData,
      error: userError,
    } =
      await supabase.auth.getUser();

    if (
      userError ||
      !userData.user
    ) {
      return NextResponse.json(
        {
          error:
            "Authentication required.",
        },
        {
          status: 401,
        },
      );
    }

    const apiKey =
      process.env
        .TWELVE_DATA_API_KEY;

    if (!apiKey) {
      console.error(
        "TWELVE_DATA_API_KEY is not configured.",
      );

      return NextResponse.json(
        {
          error:
            "Market data is temporarily unavailable.",
        },
        {
          status: 500,
        },
      );
    }

    let body: MarketPriceRequest;

    try {
      const parsedBody: unknown =
        await request.json();

      if (!isRecord(parsedBody)) {
        return NextResponse.json(
          {
            error:
              "Invalid request body.",
          },
          {
            status: 400,
          },
        );
      }

      body =
        parsedBody as MarketPriceRequest;
    } catch {
      return NextResponse.json(
        {
          error:
            "Request body must be valid JSON.",
        },
        {
          status: 400,
        },
      );
    }

    const {
      symbols,
      error: symbolsError,
    } =
      normalizeSymbols(
        body.symbols,
      );

    if (symbolsError) {
      return NextResponse.json(
        {
          error:
            symbolsError,
        },
        {
          status: 400,
        },
      );
    }

    if (symbols.length === 0) {
      return NextResponse.json(
        {
          error:
            "At least one ticker symbol is required.",
        },
        {
          status: 400,
        },
      );
    }

    if (
      symbols.length >
      MAX_SYMBOLS
    ) {
      return NextResponse.json(
        {
          error:
            `You can update up to ${MAX_SYMBOLS} symbols at once on the current setup.`,
        },
        {
          status: 400,
        },
      );
    }

    const params =
      new URLSearchParams({
        symbol:
          symbols.join(","),
        apikey:
          apiKey,
      });

    let response: Response;

    try {
      response = await fetch(
        `https://api.twelvedata.com/price?${params.toString()}`,
        {
          cache: "no-store",
        },
      );
    } catch (error) {
      console.error(
        "Twelve Data network error:",
        error,
      );

      return NextResponse.json(
        {
          error:
            "Could not reach the market data provider.",
        },
        {
          status: 502,
        },
      );
    }

    let data:
      | TwelveDataSinglePrice
      | TwelveDataBatchResponse;

    try {
      data =
        (await response.json()) as
          | TwelveDataSinglePrice
          | TwelveDataBatchResponse;
    } catch (error) {
      console.error(
        "Invalid Twelve Data response:",
        error,
      );

      return NextResponse.json(
        {
          error:
            "The market data provider returned an invalid response.",
        },
        {
          status: 502,
        },
      );
    }

    if (!response.ok) {
      console.error(
        "Twelve Data request failed:",
        response.status,
        data,
      );

      return NextResponse.json(
        {
          error:
            response.status === 429
              ? "Market data rate limit reached. Try again shortly."
              : "Market data request failed.",
        },
        {
          status:
            response.status === 429
              ? 429
              : 502,
        },
      );
    }

    if (
      symbols.length === 1 &&
      "price" in data
    ) {
      const symbol =
        symbols[0];

      const price =
        getValidPrice(
          data.price,
        );

      if (price === null) {
        return NextResponse.json(
          {
            error:
              `No valid price returned for ${symbol}.`,
          },
          {
            status: 502,
          },
        );
      }

      return NextResponse.json({
        prices: {
          [symbol]: price,
        },
        failedSymbols: [],
      });
    }

    const prices: Record<
      string,
      number
    > = {};

    const failedSymbols: string[] =
      [];

    for (
      const symbol of symbols
    ) {
      const result =
        (
          data as TwelveDataBatchResponse
        )[symbol];

      const price =
        getValidPrice(
          result?.price,
        );

      if (price !== null) {
        prices[symbol] =
          price;
      } else {
        failedSymbols.push(
          symbol,
        );
      }
    }

    return NextResponse.json({
      prices,
      failedSymbols,
    });
  } catch (error) {
    console.error(
      "Market price route error:",
      error,
    );

    return NextResponse.json(
      {
        error:
          "Could not retrieve market prices.",
      },
      {
        status: 500,
      },
    );
  }
}
