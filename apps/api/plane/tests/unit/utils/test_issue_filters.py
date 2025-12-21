import pytest
import uuid
from datetime import timedelta, date
from unittest.mock import Mock, patch
from plane.utils.issue_filters import (
    filter_valid_uuids,
    string_date_filter,
    date_filter,
    filter_state,
    filter_state_group,
    filter_estimate_point,
    filter_priority,
    filter_parent,
    filter_labels,
    filter_assignees,
    filter_mentions,
    filter_created_by,
    filter_name,
    filter_created_at,
    filter_updated_at,
    filter_start_date,
    filter_target_date,
    filter_completed_at,
    filter_issue_state_type,
    filter_project,
    filter_cycle,
    filter_module,
    filter_intake_status,
    filter_inbox_status,
    filter_sub_issue_toggle,
    filter_subscribed_issues,
    filter_start_target_date_issues,
    filter_logged_by,
    issue_filters,
    pattern,
)


@pytest.mark.unit
class TestFilterValidUUIDs:
    """Test the filter_valid_uuids function"""

    def test_filter_valid_uuids_with_valid_uuids(self):
        """Test filtering with valid UUID strings"""
        valid_uuids = [str(uuid.uuid4()) for _ in range(3)]
        result = filter_valid_uuids(valid_uuids)
        
        assert len(result) == 3
        assert all(isinstance(u, uuid.UUID) for u in result)
        assert [str(u) for u in result] == valid_uuids

    def test_filter_valid_uuids_with_invalid_uuids(self):
        """Test filtering with invalid UUID strings"""
        uuid_list = [
            str(uuid.uuid4()),
            "invalid-uuid",
            "123-456-789",
            str(uuid.uuid4()),
            "not-a-uuid",
        ]
        result = filter_valid_uuids(uuid_list)
        
        assert len(result) == 2
        assert all(isinstance(u, uuid.UUID) for u in result)

    def test_filter_valid_uuids_empty_list(self):
        """Test filtering with empty list"""
        result = filter_valid_uuids([])
        assert result == []

    def test_filter_valid_uuids_all_invalid(self):
        """Test filtering with all invalid UUIDs"""
        invalid_uuids = ["not-a-uuid", "123", "invalid", ""]
        result = filter_valid_uuids(invalid_uuids)
        assert result == []


@pytest.mark.unit 
class TestStringDateFilter:
    """Test the string_date_filter function"""

    @patch('plane.utils.issue_filters.timezone.now')
    def test_string_date_filter_months_after_fromnow(self, mock_now):
        """Test date filtering for months after from now"""
        mock_now.return_value = Mock(date=lambda: date(2023, 12, 15))
        
        issue_filter = {}
        string_date_filter(
            issue_filter=issue_filter,
            duration=2,
            subsequent="after",
            term="months",
            date_filter="target_date",
            offset="fromnow"
        )
        
        expected_date = date(2024, 2, 15)  # 2 months after
        assert issue_filter["target_date__gte"] == expected_date

    @patch('plane.utils.issue_filters.timezone.now')
    def test_string_date_filter_months_before(self, mock_now):
        """Test date filtering for months before"""
        mock_now.return_value = Mock(date=lambda: date(2023, 12, 15))
        
        issue_filter = {}
        string_date_filter(
            issue_filter=issue_filter,
            duration=1,
            subsequent="before",
            term="months",
            date_filter="created_at",
            offset="ago"
        )
        
        expected_date = date(2023, 11, 15)  # 1 month before
        assert issue_filter["created_at__lte"] == expected_date

    @patch('plane.utils.issue_filters.timezone.now')
    def test_string_date_filter_weeks_after(self, mock_now):
        """Test date filtering for weeks after"""
        mock_now.return_value = Mock(date=lambda: date(2023, 12, 15))
        
        issue_filter = {}
        string_date_filter(
            issue_filter=issue_filter,
            duration=3,
            subsequent="after",
            term="weeks",
            date_filter="start_date",
            offset="ago"
        )
        
        expected_date = date(2023, 12, 8)  # 3 weeks before
        assert issue_filter["start_date__gte"] == expected_date


@pytest.mark.unit
class TestDateFilter:
    """Test the date_filter function"""

    def test_date_filter_with_pattern_match(self):
        """Test date filter with pattern matching"""
        issue_filter = {}
        queries = ["2_months;after;fromnow"]
        
        with patch('plane.utils.issue_filters.string_date_filter') as mock_string_filter:
            date_filter(issue_filter, "created_at__date", queries)
            mock_string_filter.assert_called_once_with(
                issue_filter=issue_filter,
                duration=2,
                subsequent="after",
                term="months",
                date_filter="created_at__date",
                offset="fromnow"
            )

    def test_date_filter_with_after(self):
        """Test date filter with after keyword"""
        issue_filter = {}
        queries = ["2023-12-01;after"]
        
        date_filter(issue_filter, "created_at__date", queries)
        assert issue_filter["created_at__date__gte"] == "2023-12-01"

    def test_date_filter_with_before(self):
        """Test date filter with before (no after keyword)"""
        issue_filter = {}
        queries = ["2023-12-31;before"]
        
        date_filter(issue_filter, "target_date", queries)
        assert issue_filter["target_date__lte"] == "2023-12-31"

    def test_date_filter_single_value(self):
        """Test date filter with single date value"""
        issue_filter = {}
        queries = ["2023-12-15"]
        
        date_filter(issue_filter, "start_date", queries)
        assert issue_filter["start_date__contains"] == "2023-12-15"


@pytest.mark.unit
class TestPriorityFilter:
    """Test the filter_priority function"""

    def test_filter_priority_get_method(self):
        """Test priority filter with GET method"""
        params = {"priority": "urgent,high,medium"}
        issue_filter = {}
        
        filter_priority(params, issue_filter, "GET")
        assert issue_filter["priority__in"] == ["urgent", "high", "medium"]

    def test_filter_priority_post_method(self):
        """Test priority filter with POST method"""
        params = {"priority": ["urgent", "low"]}
        issue_filter = {}
        
        filter_priority(params, issue_filter, "POST")
        assert issue_filter["priority__in"] == ["urgent", "low"]

    def test_filter_priority_excludes_null(self):
        """Test priority filter excludes null values"""
        params = {"priority": "urgent,high,null,medium"}
        issue_filter = {}
        
        filter_priority(params, issue_filter, "GET")
        assert issue_filter["priority__in"] == ["urgent", "high", "medium"]

    def test_filter_priority_empty_or_null(self):
        """Test priority filter with empty or null values"""
        params = {"priority": "null"}
        issue_filter = {}
        
        filter_priority(params, issue_filter, "GET")
        assert "priority__in" not in issue_filter

        params = {"priority": ""}
        filter_priority(params, issue_filter, "GET")
        assert "priority__in" not in issue_filter


@pytest.mark.unit
class TestStateFilter:
    """Test the filter_state function"""

    def test_filter_state_get_method(self):
        """Test state filter with GET method"""
        test_uuid = str(uuid.uuid4())
        params = {"state": f"{test_uuid},another_uuid"}
        issue_filter = {}
        
        with patch('plane.utils.issue_filters.filter_valid_uuids') as mock_filter_uuids:
            mock_filter_uuids.return_value = [uuid.UUID(test_uuid)]
            
            filter_state(params, issue_filter, "GET")
            assert issue_filter["state__in"] == [uuid.UUID(test_uuid)]
            mock_filter_uuids.assert_called_once_with([test_uuid, "another_uuid"])

    def test_filter_state_post_method(self):
        """Test state filter with POST method"""
        test_uuids = [str(uuid.uuid4()), str(uuid.uuid4())]
        params = {"state": test_uuids}
        issue_filter = {}
        
        filter_state(params, issue_filter, "POST")
        assert issue_filter["state__in"] == test_uuids


@pytest.mark.unit
class TestParentFilter:
    """Test the filter_parent function"""

    def test_filter_parent_with_none(self):
        """Test parent filter with None value"""
        params = {"parent": "None,uuid1,uuid2"}
        issue_filter = {}
        
        with patch('plane.utils.issue_filters.filter_valid_uuids') as mock_filter_uuids:
            mock_filter_uuids.return_value = [uuid.UUID("uuid1"), uuid.UUID("uuid2")]
            
            filter_parent(params, issue_filter, "GET")
            assert issue_filter["parent__isnull"] is True
            assert "parent__in" in issue_filter

    def test_filter_parent_without_none(self):
        """Test parent filter without None value"""
        params = {"parent": "uuid1,uuid2"}
        issue_filter = {}
        
        with patch('plane.utils.issue_filters.filter_valid_uuids') as mock_filter_uuids:
            mock_filter_uuids.return_value = [uuid.UUID("uuid1")]
            
            filter_parent(params, issue_filter, "GET")
            assert "parent__isnull" not in issue_filter
            assert "parent__in" in issue_filter


@pytest.mark.unit
class TestLabelsFilter:
    """Test the filter_labels function"""

    def test_filter_labels_with_none(self):
        """Test labels filter with None value"""
        params = {"labels": "None,label1,label2"}
        issue_filter = {}
        
        with patch('plane.utils.issue_filters.filter_valid_uuids') as mock_filter_uuids:
            mock_filter_uuids.return_value = [uuid.UUID("label1"), uuid.UUID("label2")]
            
            filter_labels(params, issue_filter, "GET")
            assert issue_filter["labels__isnull"] is True
            assert issue_filter["label_issue__deleted_at__isnull"] is True

    def test_filter_labels_without_none(self):
        """Test labels filter without None value"""
        params = {"labels": "label1,label2"}
        issue_filter = {}
        
        with patch('plane.utils.issue_filters.filter_valid_uuids') as mock_filter_uuids:
            mock_filter_uuids.return_value = [uuid.UUID("label1")]
            
            filter_labels(params, issue_filter, "GET")
            assert "labels__isnull" not in issue_filter
            assert issue_filter["label_issue__deleted_at__isnull"] is True


@pytest.mark.unit
class TestAssigneesFilter:
    """Test the filter_assignees function"""

    def test_filter_assignees_with_none(self):
        """Test assignees filter with None value"""
        params = {"assignees": "None,user1,user2"}
        issue_filter = {}
        
        with patch('plane.utils.issue_filters.filter_valid_uuids') as mock_filter_uuids:
            mock_filter_uuids.return_value = [uuid.UUID("user1"), uuid.UUID("user2")]
            
            filter_assignees(params, issue_filter, "GET")
            assert issue_filter["assignees__isnull"] is True
            assert issue_filter["issue_assignee__deleted_at__isnull"] is True

    def test_filter_assignees_without_none(self):
        """Test assignees filter without None value"""
        params = {"assignees": "user1,user2"}
        issue_filter = {}
        
        with patch('plane.utils.issue_filters.filter_valid_uuids') as mock_filter_uuids:
            mock_filter_uuids.return_value = [uuid.UUID("user1")]
            
            filter_assignees(params, issue_filter, "GET")
            assert "assignees__isnull" not in issue_filter
            assert issue_filter["issue_assignee__deleted_at__isnull"] is True


@pytest.mark.unit
class TestNameFilter:
    """Test the filter_name function"""

    def test_filter_name_with_value(self):
        """Test name filter with value"""
        params = {"name": "test issue"}
        issue_filter = {}
        
        filter_name(params, issue_filter, "GET")
        assert issue_filter["name__icontains"] == "test issue"

    def test_filter_name_empty(self):
        """Test name filter with empty value"""
        params = {"name": ""}
        issue_filter = {}
        
        filter_name(params, issue_filter, "GET")
        assert "name__icontains" not in issue_filter

    def test_filter_name_missing(self):
        """Test name filter with missing key"""
        params = {}
        issue_filter = {}
        
        filter_name(params, issue_filter, "GET")
        assert "name__icontains" not in issue_filter


@pytest.mark.unit
class TestIssueStateTypeFilter:
    """Test the filter_issue_state_type function"""

    def test_filter_issue_state_type_all(self):
        """Test issue state type filter with 'all'"""
        params = {"type": "all"}
        issue_filter = {}
        
        filter_issue_state_type(params, issue_filter, "GET")
        expected = ["backlog", "unstarted", "started", "completed", "cancelled"]
        assert issue_filter["state__group__in"] == expected

    def test_filter_issue_state_type_backlog(self):
        """Test issue state type filter with 'backlog'"""
        params = {"type": "backlog"}
        issue_filter = {}
        
        filter_issue_state_type(params, issue_filter, "GET")
        assert issue_filter["state__group__in"] == ["backlog"]

    def test_filter_issue_state_type_active(self):
        """Test issue state type filter with 'active'"""
        params = {"type": "active"}
        issue_filter = {}
        
        filter_issue_state_type(params, issue_filter, "GET")
        assert issue_filter["state__group__in"] == ["unstarted", "started"]

    def test_filter_issue_state_type_default(self):
        """Test issue state type filter with unknown type defaults to 'all'"""
        params = {"type": "unknown"}
        issue_filter = {}
        
        filter_issue_state_type(params, issue_filter, "GET")
        expected = ["backlog", "unstarted", "started", "completed", "cancelled"]
        assert issue_filter["state__group__in"] == expected


@pytest.mark.unit
class TestSubscribedIssuesFilter:
    """Test the filter_subscribed_issues function"""

    def test_filter_subscribed_issues_get_method(self):
        """Test subscribed issues filter with GET method"""
        params = {"subscriber": "user1,user2"}
        issue_filter = {}
        
        with patch('plane.utils.issue_filters.filter_valid_uuids') as mock_filter_uuids:
            mock_filter_uuids.return_value = [uuid.UUID("user1"), uuid.UUID("user2")]
            
            filter_subscribed_issues(params, issue_filter, "GET")
            assert issue_filter["issue_subscribers__subscriber_id__in"] == [uuid.UUID("user1"), uuid.UUID("user2")]
            assert issue_filter["issue_subscribers__deleted_at__isnull"] is True

    def test_filter_subscribed_issues_post_method(self):
        """Test subscribed issues filter with POST method"""
        params = {"subscriber": [str(uuid.uuid4()), str(uuid.uuid4())]}
        issue_filter = {}
        
        filter_subscribed_issues(params, issue_filter, "POST")
        assert issue_filter["issue_subscribers__subscriber_id__in"] == params["subscriber"]
        assert issue_filter["issue_subscribers__deleted_at__isnull"] is True


@pytest.mark.unit
class TestIssueFiltersMainFunction:
    """Test the main issue_filters function"""

    def test_issue_filters_applies_multiple_filters(self):
        """Test that issue_filters applies multiple relevant filters"""
        query_params = {
            "priority": "urgent,high",
            "name": "test",
            "type": "backlog"
        }
        
        with patch('plane.utils.issue_filters.filter_priority') as mock_priority, \
             patch('plane.utils.issue_filters.filter_name') as mock_name, \
             patch('plane.utils.issue_filters.filter_issue_state_type') as mock_type:
            
            issue_filters(query_params, "GET")
            
            mock_priority.assert_called_once()
            mock_name.assert_called_once()
            mock_type.assert_called_once()

    def test_issue_filters_ignores_unknown_filters(self):
        """Test that issue_filters ignores unknown filter keys"""
        query_params = {
            "unknown_filter": "value",
            "another_unknown": ["value1", "value2"]
        }
        
        issue_filter = issue_filters(query_params, "GET")
        assert issue_filter == {}

    def test_issue_filters_with_prefix(self):
        """Test that issue_filters passes prefix to filter functions"""
        query_params = {"priority": "urgent"}
        prefix = "test_"
        
        with patch('plane.utils.issue_filters.filter_priority') as mock_filter:
            issue_filters(query_params, "GET", prefix)
            
            # Check that the filter was called with the correct prefix
            mock_filter.assert_called_once_with(query_params, {}, "GET", prefix)


@pytest.mark.unit
class TestFilterEdgeCases:
    """Test edge cases in filter functions"""

    def test_filter_cycle_with_none(self):
        """Test cycle filter with None value"""
        params = {"cycle": "None,cycle1"}
        issue_filter = {}
        
        with patch('plane.utils.issue_filters.filter_valid_uuids') as mock_filter_uuids:
            mock_filter_uuids.return_value = [uuid.UUID("cycle1")]
            
            filter_cycle(params, issue_filter, "GET")
            assert issue_filter["issue_cycle__cycle_id__isnull"] is True
            assert issue_filter["issue_cycle__deleted_at__isnull"] is True

    def test_filter_module_with_none(self):
        """Test module filter with None value"""
        params = {"module": "None,module1"}
        issue_filter = {}
        
        with patch('plane.utils.issue_filters.filter_valid_uuids') as mock_filter_uuids:
            mock_filter_uuids.return_value = [uuid.UUID("module1")]
            
            filter_module(params, issue_filter, "GET")
            assert issue_filter["issue_module__module_id__isnull"] is True
            assert issue_filter["issue_module__deleted_at__isnull"] is True

    def test_filter_sub_issue_toggle_false(self):
        """Test sub issue toggle filter with false"""
        params = {"sub_issue": "false"}
        issue_filter = {}
        
        filter_sub_issue_toggle(params, issue_filter, "GET")
        assert issue_filter["parent__isnull"] is True

    def test_filter_start_target_date_true(self):
        """Test start target date filter with true"""
        params = {"start_target_date": "true"}
        issue_filter = {}
        
        filter_start_target_date_issues(params, issue_filter, "GET")
        assert issue_filter["target_date__isnull"] is False
        assert issue_filter["start_date__isnull"] is False

    def test_pattern_regex(self):
        """Test that the pattern regex matches expected formats"""
        import re
        assert pattern.match("2_months")
        assert pattern.match("12_weeks")
        assert not pattern.match("months")
        assert not pattern.match("2_days")
        assert not pattern.match("invalid")


@pytest.mark.unit
class TestDateFilterFunctions:
    """Test the various date filter functions"""

    def test_filter_created_at_get_method(self):
        """Test created_at filter with GET method"""
        params = {"created_at": "2023-12-01,2023-12-31"}
        issue_filter = {}
        
        with patch('plane.utils.issue_filters.date_filter') as mock_date_filter:
            filter_created_at(params, issue_filter, "GET")
            mock_date_filter.assert_called_once_with(
                issue_filter=issue_filter,
                date_term="created_at__date",
                queries=["2023-12-01", "2023-12-31"]
            )

    def test_filter_target_date_post_method(self):
        """Test target_date filter with POST method"""
        params = {"target_date": ["2024-01-15"]}
        issue_filter = {}
        
        filter_target_date(params, issue_filter, "POST")
        assert issue_filter["target_date"] == ["2024-01-15"]

    def test_filter_start_date_direct_assignment(self):
        """Test start_date filter with direct assignment"""
        params = {"start_date": "2024-01-01"}
        issue_filter = {}
        
        filter_start_date(params, issue_filter, "POST")
        assert issue_filter["start_date"] == "2024-01-01"