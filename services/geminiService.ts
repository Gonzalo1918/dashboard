
import { GoogleGenAI, Type } from "@google/genai";
import { SheetData, Insight, ChartRecommendation } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const analyzeData = async (data: any[][], headers: string[]): Promise<{ insights: Insight[], charts: ChartRecommendation[] }> => {
  // Sample a few rows for the model to understand the context
  const sampleData = data.slice(0, 10);
  
  const prompt = `
    Analyze this spreadsheet data and provide professional insights and chart recommendations.
    Headers: ${headers.join(', ')}
    Sample Data (first 10 rows): ${JSON.stringify(sampleData)}
    
    Tasks:
    1. Provide 3-4 distinct insights about trends, anomalies, or summaries.
    2. Provide 2-3 chart recommendations including the data points to plot.
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            insights: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  description: { type: Type.STRING },
                  type: { type: Type.STRING, enum: ['info', 'warning', 'success'] }
                },
                required: ['title', 'description', 'type']
              }
            },
            charts: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  type: { type: Type.STRING, enum: ['bar', 'line', 'pie', 'area'] },
                  title: { type: Type.STRING },
                  xAxis: { type: Type.STRING },
                  yAxis: { type: Type.STRING },
                  data: { 
                    type: Type.ARRAY, 
                    items: { type: Type.OBJECT, properties: {} } // Flexible object for actual plot data
                  }
                },
                required: ['type', 'title', 'xAxis', 'yAxis', 'data']
              }
            }
          },
          required: ['insights', 'charts']
        }
      }
    });

    const result = JSON.parse(response.text || '{}');
    return result;
  } catch (error) {
    console.error("Gemini Analysis Error:", error);
    return { insights: [], charts: [] };
  }
};
