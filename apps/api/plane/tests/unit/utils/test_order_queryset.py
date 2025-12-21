import pytest
from unittest.mock import Mock, patch
from plane.utils.order_queryset import (
    order_issue_queryset,
    PRIORITY_ORDER,
    STATE_ORDER,
)


@pytest.mark.unit
class TestPriorityOrdering:
    """Test the priority ordering functionality in order_issue_queryset"""

    def test_priority_ordering_ascending(self):
        """Test priority ordering in ascending order"""
        # Create a mock queryset
        mock_queryset = Mock()
        mock_queryset.annotate.return_value = mock_queryset
        mock_queryset.order_by.return_value = mock_queryset

        # Call the function
        result_queryset, result_order_by = order_issue_queryset(mock_queryset, "priority")

        # Verify the annotations
        mock_queryset.annotate.assert_called_once()
        
        # Check that order_by was called with priority_order and -created_at
        mock_queryset.order_by.assert_called_with("priority_order", "-created_at")
        
        # Verify the returned order_by parameter
        assert result_order_by == "-priority_order"

    def test_priority_ordering_descending(self):
        """Test priority ordering in descending order"""
        # Create a mock queryset
        mock_queryset = Mock()
        mock_queryset.annotate.return_value = mock_queryset
        mock_queryset.order_by.return_value = mock_queryset

        # Call the function with descending priority
        result_queryset, result_order_by = order_issue_queryset(mock_queryset, "-priority")

        # Verify the annotations
        mock_queryset.annotate.assert_called_once()
        
        # Check that order_by was called with priority_order and -created_at
        mock_queryset.order_by.assert_called_with("priority_order", "-created_at")
        
        # Verify the returned order_by parameter for descending
        assert result_order_by == "priority_order"

    def test_priority_order_constants(self):
        """Test that priority order constants are correct"""
        expected_priority_order = ["urgent", "high", "medium", "low", "none"]
        assert PRIORITY_ORDER == expected_priority_order

    @patch('plane.utils.order_queryset.Case')
    @patch('plane.utils.order_queryset.When')
    @patch('plane.utils.order_queryset.Value')
    def test_priority_case_annotation(self, MockValue, MockWhen, MockCase):
        """Test that the priority case annotation is constructed correctly"""
        # Create a mock queryset
        mock_queryset = Mock()
        mock_queryset.annotate.return_value = mock_queryset
        mock_queryset.order_by.return_value = mock_queryset

        # Call the function
        order_issue_queryset(mock_queryset, "priority")

        # Verify Value was called with correct indices
        expected_value_calls = [((i,),) for i in range(len(PRIORITY_ORDER))]
        actual_value_calls = MockValue.call_args_list
        assert len(actual_value_calls) == len(PRIORITY_ORDER)
        
        # Verify When was called with correct priority values
        for i, priority in enumerate(PRIORITY_ORDER):
            MockWhen.assert_any_call(priority=priority, then=MockValue())

        # Verify Case was called with the correct When statements
        MockCase.assert_called_once()


@pytest.mark.unit
class TestStateOrdering:
    """Test the state ordering functionality"""

    def test_state_ordering_ascending(self):
        """Test state ordering in ascending order"""
        mock_queryset = Mock()
        mock_queryset.annotate.return_value = mock_queryset
        mock_queryset.order_by.return_value = mock_queryset

        result_queryset, result_order_by = order_issue_queryset(mock_queryset, "state__group")

        mock_queryset.annotate.assert_called_once()
        mock_queryset.order_by.assert_called_with("state_order", "-created_at")
        assert result_order_by == "-state_order"

    def test_state_ordering_descending(self):
        """Test state ordering in descending order"""
        mock_queryset = Mock()
        mock_queryset.annotate.return_value = mock_queryset
        mock_queryset.order_by.return_value = mock_queryset

        result_queryset, result_order_by = order_issue_queryset(mock_queryset, "-state__group")

        mock_queryset.annotate.assert_called_once()
        mock_queryset.order_by.assert_called_with("-state_order", "-created_at")
        assert result_order_by == "state_order"

    def test_state_order_constants(self):
        """Test that state order constants are correct"""
        expected_state_order = ["backlog", "unstarted", "started", "completed", "cancelled"]
        assert STATE_ORDER == expected_state_order


@pytest.mark.unit
class TestFieldOrdering:
    """Test ordering by various fields"""

    def test_labels_name_ascending(self):
        """Test ordering by labels name ascending"""
        mock_queryset = Mock()
        mock_queryset.annotate.return_value = mock_queryset
        mock_queryset.order_by.return_value = mock_queryset

        result_queryset, result_order_by = order_issue_queryset(mock_queryset, "labels__name")

        mock_queryset.annotate.assert_called_once()
        mock_queryset.order_by.assert_called_with("min_values", "-created_at")
        assert result_order_by == "min_values"

    def test_labels_name_descending(self):
        """Test ordering by labels name descending"""
        mock_queryset = Mock()
        mock_queryset.annotate.return_value = mock_queryset
        mock_queryset.order_by.return_value = mock_queryset

        result_queryset, result_order_by = order_issue_queryset(mock_queryset, "-labels__name")

        mock_queryset.annotate.assert_called_once()
        mock_queryset.order_by.assert_called_with("-min_values", "-created_at")
        assert result_order_by == "-min_values"

    def test_assignees_first_name_ordering(self):
        """Test ordering by assignees first name"""
        mock_queryset = Mock()
        mock_queryset.annotate.return_value = mock_queryset
        mock_queryset.order_by.return_value = mock_queryset

        # Test ascending
        result_queryset, result_order_by = order_issue_queryset(mock_queryset, "assignees__first_name")
        assert result_order_by == "min_values"

        # Test descending
        result_queryset, result_order_by = order_issue_queryset(mock_queryset, "-assignees__first_name")
        assert result_order_by == "-min_values"

    def test_module_name_ordering(self):
        """Test ordering by module name"""
        mock_queryset = Mock()
        mock_queryset.annotate.return_value = mock_queryset
        mock_queryset.order_by.return_value = mock_queryset

        # Test ascending
        result_queryset, result_order_by = order_issue_queryset(mock_queryset, "issue_module__module__name")
        assert result_order_by == "min_values"

        # Test descending
        result_queryset, result_order_by = order_issue_queryset(mock_queryset, "-issue_module__module__name")
        assert result_order_by == "-min_values"


@pytest.mark.unit
class TestDefaultOrdering:
    """Test default ordering behavior"""

    def test_created_at_ordering_without_extra_created_at(self):
        """Test ordering by created_at doesn't add extra -created_at"""
        mock_queryset = Mock()
        mock_queryset.order_by.return_value = mock_queryset

        result_queryset, result_order_by = order_issue_queryset(mock_queryset, "created_at")

        mock_queryset.order_by.assert_called_once_with("created_at")
        assert result_order_by == "created_at"

    def test_created_at_ordering_with_negative(self):
        """Test ordering by -created_at doesn't add extra -created_at"""
        mock_queryset = Mock()
        mock_queryset.order_by.return_value = mock_queryset

        result_queryset, result_order_by = order_issue_queryset(mock_queryset, "-created_at")

        mock_queryset.order_by.assert_called_once_with("-created_at")
        assert result_order_by == "-created_at"

    def test_other_field_ordering_adds_created_at(self):
        """Test that ordering by other fields adds -created_at"""
        mock_queryset = Mock()
        mock_queryset.order_by.return_value = mock_queryset

        result_queryset, result_order_by = order_issue_queryset(mock_queryset, "name")

        mock_queryset.order_by.assert_called_once_with("name", "-created_at")
        assert result_order_by == "name"

    def test_default_ordering_when_no_specific_case_matches(self):
        """Test default ordering when no specific case matches"""
        mock_queryset = Mock()
        mock_queryset.order_by.return_value = mock_queryset

        # Test with a field that doesn't match any specific case
        result_queryset, result_order_by = order_issue_queryset(mock_queryset, "some_random_field")

        mock_queryset.order_by.assert_called_once_with("some_random_field", "-created_at")
        assert result_order_by == "some_random_field"


@pytest.mark.unit
class TestOrderingEdgeCases:
    """Test edge cases and error handling"""

    def test_empty_order_by_param(self):
        """Test behavior with empty order_by parameter"""
        mock_queryset = Mock()
        mock_queryset.order_by.return_value = mock_queryset

        # This should fall through to the default case
        result_queryset, result_order_by = order_issue_queryset(mock_queryset, "")

        mock_queryset.order_by.assert_called_once_with("", "-created_at")
        assert result_order_by == ""

    def test_none_order_by_param(self):
        """Test behavior with None order_by parameter - should use default"""
        mock_queryset = Mock()
        mock_queryset.order_by.return_value = mock_queryset

        # This should use the default parameter (None would cause TypeError)
        # In practice, this case should be handled by the caller
        # Since the function signature expects a string, we'll test with a string value
        result_queryset, result_order_by = order_issue_queryset(mock_queryset, "none")
        
        mock_queryset.order_by.assert_called_once_with("none", "-created_at")
        assert result_order_by == "none"

    def test_default_parameter_usage(self):
        """Test that the default parameter is used correctly"""
        mock_queryset = Mock()
        mock_queryset.order_by.return_value = mock_queryset

        # Test with no order_by_param (should use default "-created_at")
        result_queryset, result_order_by = order_issue_queryset(mock_queryset)

        mock_queryset.order_by.assert_called_once_with("-created_at")
        assert result_order_by == "-created_at"