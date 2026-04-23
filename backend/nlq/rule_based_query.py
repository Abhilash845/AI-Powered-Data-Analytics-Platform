import re

class RuleBasedQueryEngine:
    """Simple rule-based natural language query processor"""
    
    def __init__(self, df):
        self.df = df
        self.columns = df.columns.tolist()
        
    def parse_query(self, query):
        """Parse natural language query and map to operations"""
        query_lower = query.lower()
        
        # Statistical queries
        if any(word in query_lower for word in ['average', 'mean']):
            return self._handle_average_query(query_lower)
        
        elif any(word in query_lower for word in ['sum', 'total']):
            return self._handle_sum_query(query_lower)
        
        elif any(word in query_lower for word in ['max', 'maximum', 'highest']):
            return self._handle_max_query(query_lower)
        
        elif any(word in query_lower for word in ['min', 'minimum', 'lowest']):
            return self._handle_min_query(query_lower)
        
        elif any(word in query_lower for word in ['count', 'how many']):
            return self._handle_count_query(query_lower)
        
        elif 'correlation' in query_lower or 'correlated' in query_lower:
            return self._handle_correlation_query(query_lower)
        
        elif 'distribution' in query_lower or 'spread' in query_lower:
            return self._handle_distribution_query(query_lower)
        
        elif any(word in query_lower for word in ['group by', 'grouped by']):
            return self._handle_groupby_query(query_lower)
        
        elif 'compare' in query_lower:
            return self._handle_compare_query(query_lower)
        
        else:
            return {
                'success': False,
                'message': 'Could not understand the query. Try asking about average, sum, max, min, count, correlation, or distribution.'
            }
    
    def _extract_column_name(self, query):
        """Extract column name from query"""
        for col in self.columns:
            if col.lower() in query:
                return col
        return None
    
    def _extract_columns(self, query):
        """Extract multiple column names from query"""
        found_columns = []
        for col in self.columns:
            if col.lower() in query:
                found_columns.append(col)
        return found_columns
    
    def _handle_average_query(self, query):
        """Handle average/mean queries"""
        column = self._extract_column_name(query)
        if not column:
            return {'success': False, 'message': 'Could not identify column name'}
        
        if column not in self.df.select_dtypes(include=['number']).columns:
            return {'success': False, 'message': f'{column} is not a numeric column'}
        
        result = float(self.df[column].mean())
        return {
            'success': True,
            'operation': 'average',
            'column': column,
            'result': result,
            'message': f'The average of {column} is {result:.2f}'
        }
    
    def _handle_sum_query(self, query):
        """Handle sum/total queries"""
        column = self._extract_column_name(query)
        if not column:
            return {'success': False, 'message': 'Could not identify column name'}
        
        if column not in self.df.select_dtypes(include=['number']).columns:
            return {'success': False, 'message': f'{column} is not a numeric column'}
        
        result = float(self.df[column].sum())
        return {
            'success': True,
            'operation': 'sum',
            'column': column,
            'result': result,
            'message': f'The sum of {column} is {result:.2f}'
        }
    
    def _handle_max_query(self, query):
        """Handle max/maximum queries"""
        column = self._extract_column_name(query)
        if not column:
            return {'success': False, 'message': 'Could not identify column name'}
        
        if column not in self.df.select_dtypes(include=['number']).columns:
            return {'success': False, 'message': f'{column} is not a numeric column'}
        
        result = float(self.df[column].max())
        return {
            'success': True,
            'operation': 'max',
            'column': column,
            'result': result,
            'message': f'The maximum value of {column} is {result:.2f}'
        }
    
    def _handle_min_query(self, query):
        """Handle min/minimum queries"""
        column = self._extract_column_name(query)
        if not column:
            return {'success': False, 'message': 'Could not identify column name'}
        
        if column not in self.df.select_dtypes(include=['number']).columns:
            return {'success': False, 'message': f'{column} is not a numeric column'}
        
        result = float(self.df[column].min())
        return {
            'success': True,
            'operation': 'min',
            'column': column,
            'result': result,
            'message': f'The minimum value of {column} is {result:.2f}'
        }
    
    def _handle_count_query(self, query):
        """Handle count queries"""
        column = self._extract_column_name(query)
        
        if column:
            result = int(self.df[column].count())
            return {
                'success': True,
                'operation': 'count',
                'column': column,
                'result': result,
                'message': f'There are {result} non-null values in {column}'
            }
        else:
            result = len(self.df)
            return {
                'success': True,
                'operation': 'count',
                'result': result,
                'message': f'There are {result} rows in the dataset'
            }
    
    def _handle_correlation_query(self, query):
        """Handle correlation queries"""
        columns = self._extract_columns(query)
        
        if len(columns) < 2:
            return {'success': False, 'message': 'Need at least two column names for correlation'}
        
        col1, col2 = columns[0], columns[1]
        
        if col1 not in self.df.select_dtypes(include=['number']).columns or \
           col2 not in self.df.select_dtypes(include=['number']).columns:
            return {'success': False, 'message': 'Both columns must be numeric for correlation'}
        
        result = float(self.df[col1].corr(self.df[col2]))
        return {
            'success': True,
            'operation': 'correlation',
            'columns': [col1, col2],
            'result': result,
            'message': f'The correlation between {col1} and {col2} is {result:.3f}'
        }
    
    def _handle_distribution_query(self, query):
        """Handle distribution queries"""
        column = self._extract_column_name(query)
        if not column:
            return {'success': False, 'message': 'Could not identify column name'}
        
        from eda.statistics import get_distribution_data
        distribution = get_distribution_data(self.df, column)
        
        return {
            'success': True,
            'operation': 'distribution',
            'column': column,
            'result': distribution,
            'message': f'Distribution data for {column} retrieved'
        }
    
    def _handle_groupby_query(self, query):
        """Handle group by queries"""
        columns = self._extract_columns(query)
        
        if len(columns) < 2:
            return {'success': False, 'message': 'Need at least two columns for grouping'}
        
        group_col = columns[0]
        agg_col = columns[1]
        
        # Determine aggregation function
        if 'average' in query or 'mean' in query:
            result = self.df.groupby(group_col)[agg_col].mean().to_dict()
            operation = 'mean'
        elif 'sum' in query or 'total' in query:
            result = self.df.groupby(group_col)[agg_col].sum().to_dict()
            operation = 'sum'
        elif 'count' in query:
            result = self.df.groupby(group_col)[agg_col].count().to_dict()
            operation = 'count'
        else:
            result = self.df.groupby(group_col)[agg_col].mean().to_dict()
            operation = 'mean'
        
        return {
            'success': True,
            'operation': 'groupby',
            'group_column': group_col,
            'aggregate_column': agg_col,
            'aggregation': operation,
            'result': result,
            'message': f'{operation.capitalize()} of {agg_col} grouped by {group_col}'
        }
    
    def _handle_compare_query(self, query):
        """Handle comparison queries"""
        columns = self._extract_columns(query)
        
        if len(columns) < 2:
            return {'success': False, 'message': 'Need at least two columns to compare'}
        
        result = {}
        for col in columns:
            if col in self.df.select_dtypes(include=['number']).columns:
                result[col] = {
                    'mean': float(self.df[col].mean()),
                    'median': float(self.df[col].median()),
                    'std': float(self.df[col].std())
                }
        
        return {
            'success': True,
            'operation': 'compare',
            'columns': columns,
            'result': result,
            'message': f'Comparison of {", ".join(columns)}'
        }

def process_nlq(df, query):
    """Process natural language query"""
    engine = RuleBasedQueryEngine(df)
    return engine.parse_query(query)
